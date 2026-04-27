import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { PatientEntity } from '../patient/entities/patient.entity';
import { ClinicalHistoryEntity } from '../clinical-history/entities/clinical-history.entity';
import { ClinicalHistoryNoteEntity } from '../clinical-history-note/entities/clinical-history-note.entity';
import { DoctorEntity } from '../doctor/entities/doctor.entity';
import { Gender } from '../common/enums/gender';
import { OrganizationRole } from '../common/enums/roles';

import { AppointmentEntity } from '../appointment/entities/appointment.entity';

@Injectable()
export class GeneralReportsService {
  constructor(
    @InjectRepository(PatientEntity)
    private readonly patientRepository: Repository<PatientEntity>,
    @InjectRepository(ClinicalHistoryEntity)
    private readonly clinicalHistoryRepository: Repository<ClinicalHistoryEntity>,
    @InjectRepository(ClinicalHistoryNoteEntity)
    private readonly noteRepository: Repository<ClinicalHistoryNoteEntity>,
    @InjectRepository(DoctorEntity)
    private readonly doctorRepository: Repository<DoctorEntity>,
    @InjectRepository(AppointmentEntity)
    private readonly appointmentRepository: Repository<AppointmentEntity>,
  ) {}

  // Helper para aplicar filtros según el perfil del usuario (Organización y Doctor)
  private applyProfileFilter(
    qb: SelectQueryBuilder<any>,
    user: any,
    alias: string,
  ): SelectQueryBuilder<any> {
    // 1. Filtrado por Organización (Multitenencia)
    if (user?.organization?.id) {
      // Si la entidad tiene organization_id directo
      const entitiesWithDirectOrg = ['p', 'd', 'patient', 'doctor'];
      if (entitiesWithDirectOrg.includes(alias)) {
        qb.andWhere(`${alias}.organization_id = :orgId`, {
          orgId: user.organization.id,
        });
      } else if (alias === 'n' || alias === 'note') {
        // ClinicalHistoryNote no tiene organization_id directo, se filtra vía ClinicalHistory -> Patient
        qb.innerJoin(`${alias}.clinicalHistory`, 'note_ch')
          .innerJoin('note_ch.patient', 'note_p')
          .andWhere('note_p.organization_id = :orgId', {
            orgId: user.organization.id,
          });
      } else if (alias === 'history') {
        // ClinicalHistory no tiene organization_id directo, se filtra vía Patient
        qb.innerJoin(`${alias}.patient`, 'h_p').andWhere(
          'h_p.organization_id = :orgId',
          { orgId: user.organization.id },
        );
      }
    }

    // 2. Filtrado por Médico (si el usuario es Médico)
    if (
      user?.organizationRole === OrganizationRole.DOCTOR
    ) {
      const doctorId = user?.doctorProfile?.id;
      const userId = user?.id;
      if (alias === 'n' || alias === 'note') {
        // Notas: Filtramos por el ID de usuario del doctor de la historia clínica
        // Para esto necesitamos unir doctor -> user
        qb.leftJoin('note_ch.doctor', 'note_doctor')
          .leftJoin('note_doctor.user', 'note_doctor_user')
          .andWhere('note_doctor_user.id = :userId', { userId });
      } else if (alias === 'history') {
        // Historias: Filtramos por el ID de usuario del doctor
        qb.leftJoin(`${alias}.doctor`, 'h_doctor')
          .leftJoin('h_doctor.user', 'h_user')
          .andWhere(
            '(h_user.id = :userId OR history.patientId IN (SELECT p2.id FROM patients p2 WHERE p2.created_by_id = :userId))',
            { userId },
          );
      } else if (alias === 'p' || alias === 'patient') {
        // Pacientes asignados a mí (vía mi usuario) O creados por mí
        qb.leftJoin(`${alias}.doctor`, 'p_doctor')
          .leftJoin('p_doctor.user', 'p_user')
          .andWhere(
            ` (p_user.id = :userId OR ${alias}.created_by_id = :userId) `,
            { userId },
          );
      } else if (alias === 'a' || alias === 'appointment') {
        // Citas asignadas a mí (vía mi usuario)
        qb.leftJoin(`${alias}.doctor`, 'a_doctor')
          .leftJoin('a_doctor.user', 'a_user')
          .andWhere('a_user.id = :userId', { userId });
      }
    }

    return qb;
  }

  // Helper para convertir el parámetro timeframe en rango de fechas
  private getDates(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
  ): { startDate: Date; endDate: Date } {
    if (timeframe === 'custom' && startDateStr && endDateStr) {
      const end = new Date(endDateStr);
      end.setHours(23, 59, 59, 999);
      return {
        startDate: new Date(startDateStr),
        endDate: end,
      };
    }

    let endDate = new Date();
    let startDate = new Date();

    switch (timeframe) {
      case '1w':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '1m':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3m':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case '1y':
        startDate = new Date(endDate.getFullYear(), 0, 1); // Enero 1 del año actual
        break;
      case '6m':
        startDate = new Date(endDate.getFullYear(), 0, 1); // Enero 1 del año actual
        endDate = new Date(endDate.getFullYear(), 5, 30, 23, 59, 59, 999); // Junio 30 del año actual
        break;
      case '9m':
        startDate = new Date(endDate.getFullYear(), 0, 1); // Enero 1 del año actual
        endDate = new Date(endDate.getFullYear(), 8, 30, 23, 59, 59, 999); // Septiembre 30 del año actual
        break;
      default:
        startDate.setMonth(startDate.getMonth() - 6);
        break;
    }
    return { startDate, endDate };
  }

  async getDashboardSummary(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );

    const patientsQb = this.patientRepository.createQueryBuilder('p');
    this.applyProfileFilter(patientsQb, user, 'p');
    patientsQb
      .andWhere('p.isActive = :isActive', { isActive: true })
      .andWhere('p.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });

    const notesQb = this.noteRepository.createQueryBuilder('n');
    this.applyProfileFilter(notesQb, user, 'n');
    notesQb
      .andWhere('n.isActive = :isActive', { isActive: true })
      .andWhere('n.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });

    const doctorsQb = this.doctorRepository.createQueryBuilder('d');
    // Los doctores siempre se filtran solo por organización (no tendría sentido un doctor filtrándose a sí mismo)
    if (user?.organization?.id) {
      doctorsQb.andWhere('d.organization_id = :orgId', {
        orgId: user.organization.id,
      });
    }
    doctorsQb
      .andWhere('d.isActive = :isActive', { isActive: true })
      .andWhere('d.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });

    const [totalPatients, totalNotes, totalDoctors] = await Promise.all([
      patientsQb.getCount(),
      notesQb.getCount(),
      doctorsQb.getCount(),
    ]);

    // Calcular tasa de altas (isDischarge)
    const activeNotesQb = this.noteRepository.createQueryBuilder('n');
    this.applyProfileFilter(activeNotesQb, user, 'n');
    const totalDischarges = await activeNotesQb
      .andWhere('n.isActive = :isActive', { isActive: true })
      .andWhere('n.isDischarge = :isDischarge', { isDischarge: true })
      .andWhere('n.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getCount();

    const dischargeRate =
      totalNotes > 0 ? (totalDischarges / totalNotes) * 100 : 0;

    return {
      totalPatients,
      totalConsultations: totalNotes,
      activeDoctors: totalDoctors,
      dischargeRate: parseFloat(dischargeRate.toFixed(1)),
    };
  }

  async getSpecialtyDistribution(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );
    const qb = this.clinicalHistoryRepository.createQueryBuilder('history');
    this.applyProfileFilter(qb, user, 'history');

    return qb
      .select('history.specialty', 'specialty')
      .addSelect('COUNT(*)', 'count')
      .andWhere('history.isActive = :isActive', { isActive: true })
      .andWhere('history.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('history.specialty')
      .getRawMany();
  }

  async getPatientDemographics(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );
    const qb = this.patientRepository.createQueryBuilder('p');
    this.applyProfileFilter(qb, user, 'p');

    const patients = await qb
      .select(['p.birthDate', 'p.gender'])
      .andWhere('p.isActive = :isActive', { isActive: true })
      .andWhere('p.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getMany();

    const genderStats = { male: 0, female: 0, other: 0 };
    const ageRanges = {
      '0-12': 0,
      '13-18': 0,
      '19-60': 0,
      '60+': 0,
    };

    const now = new Date();
    patients.forEach((p) => {
      // Gender stats
      if (p.gender === Gender.MALE) genderStats.male++;
      else if (p.gender === Gender.FEMALE) genderStats.female++;
      else genderStats.other++;

      // Age stats
      if (p.birthDate) {
        const age = now.getFullYear() - new Date(p.birthDate).getFullYear();
        if (age <= 12) ageRanges['0-12']++;
        else if (age <= 18) ageRanges['13-18']++;
        else if (age <= 60) ageRanges['19-60']++;
        else ageRanges['60+']++;
      }
    });

    return { gender: genderStats, ageRanges };
  }

  async getConsultationTrends(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );

    // Si el rango es de <= 1 mes, se agrupa por dia. De lo contrario, por mes.
    const gapTime = endDate.getTime() - startDate.getTime();
    const daysDiff = gapTime / (1000 * 3600 * 24);
    const isDaily = daysDiff <= 60; // Hasta 2 meses agrupamos por día para mayor detalle

    const dateFormat = isDaily ? 'YYYY-MM-DD' : 'YYYY-MM';

    const qb = this.noteRepository.createQueryBuilder('note');
    this.applyProfileFilter(qb, user, 'note');

    const trends = await qb
      .select(`TO_CHAR(note.fecha, '${dateFormat}')`, 'date')
      .addSelect('COUNT(*)', 'count')
      .andWhere('note.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .andWhere('note.isActive = :isActive', { isActive: true })
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    return trends;
  }

  async getTopDiagnoses(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );
    const qb = this.clinicalHistoryRepository.createQueryBuilder('history');
    this.applyProfileFilter(qb, user, 'history');

    const rawData = await qb
      .select('history.diagnosticos', 'diagnosticos')
      .andWhere('history.diagnosticos IS NOT NULL')
      .andWhere('history.isActive = :isActive', { isActive: true })
      .andWhere('history.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getRawMany();

    const counts: Record<string, number> = {};
    rawData.forEach((row) => {
      // TypeORM simple-array es un array en JS si el driver lo soporta, o un string separado por comas.
      const diags = Array.isArray(row.diagnosticos)
        ? row.diagnosticos
        : typeof row.diagnosticos === 'string'
          ? row.diagnosticos.split(',')
          : [];

      diags.forEach((d: string) => {
        const clean = d.trim().toUpperCase();
        if (clean) counts[clean] = (counts[clean] || 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  async getAppointmentsStats(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );
    const qb = this.appointmentRepository.createQueryBuilder('appointment');
    this.applyProfileFilter(qb, user, 'appointment');

    const appointments = await qb
      .select(['appointment.status', 'appointment.startTime'])
      .andWhere('appointment.isActive = :isActive', { isActive: true })
      .andWhere('appointment.startTime BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getMany();

    const statusStats = { SCHEDULED: 0, COMPLETED: 0, CANCELLED: 0 };
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const appointmentsByDay = {
      'Lunes': 0, 'Martes': 0, 'Miércoles': 0, 'Jueves': 0, 'Viernes': 0, 'Sábado': 0, 'Domingo': 0
    };

    appointments.forEach((a) => {
      if (a.status) {
        statusStats[a.status] = (statusStats[a.status] || 0) + 1;
      }
      if (a.startTime) {
        const day = new Date(a.startTime).getDay();
        appointmentsByDay[dayNames[day]]++;
      }
    });

    const byDayArray = Object.entries(appointmentsByDay).map(([day, count]) => ({
      day,
      count
    }));

    // Reorder array to start from Monday to Sunday
    const orderedDays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const orderedByDayArray = orderedDays.map(d => byDayArray.find(item => item.day === d));

    return { statusStats, byDay: orderedByDayArray, total: appointments.length };
  }
}
