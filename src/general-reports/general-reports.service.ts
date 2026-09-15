import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { PatientEntity } from '../patient/entities/patient.entity';
import { ClinicalHistoryEntity } from '../clinical-history/entities/clinical-history.entity';
import { ClinicalHistoryNoteEntity } from '../clinical-history-note/entities/clinical-history-note.entity';
import { DoctorEntity } from '../doctor/entities/doctor.entity';
import { AppointmentEntity } from '../appointment/entities/appointment.entity';
import { ConsultaEntity } from '../consultas/entities/consulta.entity';
import { Gender } from '../common/enums/gender';
import { OrganizationRole } from '../common/enums/roles';

export interface DiagInfo {
  name: string;
  count: number;
  repososCount: number;
  totalDiasReposo: number;
  category: string;
}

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
    @InjectRepository(ConsultaEntity)
    private readonly consultaRepository: Repository<ConsultaEntity>,
  ) {}

  // Helper para aplicar filtros según la Organización (Multitenencia empresarial)
  private applyProfileFilter(
    qb: SelectQueryBuilder<any>,
    user: any,
    alias: string,
  ): SelectQueryBuilder<any> {
    // 1. Filtrado por Organización (Toda la organización comparte la inteligencia clínica)
    if (user?.organization?.id) {
      const entitiesWithDirectOrg = ['p', 'd', 'patient', 'doctor', 'c', 'consulta', 'appointment', 'a'];
      if (entitiesWithDirectOrg.includes(alias)) {
        qb.andWhere(`${alias}.organization_id = :orgId`, {
          orgId: user.organization.id,
        });
      } else if (alias === 'n' || alias === 'note') {
        qb.innerJoin(`${alias}.clinicalHistory`, 'note_ch')
          .innerJoin('note_ch.patient', 'note_p')
          .andWhere('note_p.organization_id = :orgId', {
            orgId: user.organization.id,
          });
      } else if (alias === 'history') {
        qb.innerJoin(`${alias}.patient`, 'h_p').andWhere(
          'h_p.organization_id = :orgId',
          { orgId: user.organization.id },
        );
      }
    }

    return qb;
  }

  // Helper para convertir el parámetro timeframe en rango de fechas móvil y dinámico
  private getDates(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
  ): { startDate: Date; endDate: Date } {
    if (timeframe === 'custom' && startDateStr && endDateStr) {
      const start = new Date(startDateStr);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDateStr);
      end.setHours(23, 59, 59, 999);
      return {
        startDate: start,
        endDate: end,
      };
    }

    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    const tf = (timeframe || '1w').toLowerCase();
    switch (tf) {
      case 'today':
      case '1d':
        break;
      case '1w':
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '1m':
      case '30d':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3m':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case '6m':
        startDate.setMonth(startDate.getMonth() - 6);
        break;
      case '9m':
        startDate.setMonth(startDate.getMonth() - 9);
        break;
      case '1y':
      case '1a':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(startDate.getDate() - 7);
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

    // 1. Total pacientes
    const patientsQb = this.patientRepository.createQueryBuilder('p');
    this.applyProfileFilter(patientsQb, user, 'p');
    const totalPatients = await patientsQb
      .andWhere('p.isActive = :isActive', { isActive: true })
      .getCount();

    // Desglose Titulares vs Beneficiarios
    const titularesQb = this.patientRepository.createQueryBuilder('p');
    this.applyProfileFilter(titularesQb, user, 'p');
    const titularesCount = await titularesQb
      .andWhere('p.isActive = :isActive', { isActive: true })
      .andWhere("(p.patientType = 'TITULAR' OR p.patientType IS NULL)")
      .getCount();

    const beneficiariosCount = totalPatients - titularesCount;

    // 2. Consultas y Chequeos Diarios en el período
    const consultasQb = this.consultaRepository.createQueryBuilder('c');
    this.applyProfileFilter(consultasQb, user, 'c');
    const totalConsultas = await consultasQb
      .andWhere('c.isActive = :isActive', { isActive: true })
      .andWhere('c.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getCount();

    // 3. Notas de evolución en el período
    const notesQb = this.noteRepository.createQueryBuilder('n');
    this.applyProfileFilter(notesQb, user, 'n');
    const totalNotes = await notesQb
      .andWhere('n.isActive = :isActive', { isActive: true })
      .andWhere('n.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getCount();

    // 4. Historias Clínicas creadas en el período
    const historiesQb = this.clinicalHistoryRepository.createQueryBuilder('history');
    this.applyProfileFilter(historiesQb, user, 'history');
    const totalHistories = await historiesQb
      .andWhere('history.isActive = :isActive', { isActive: true })
      .andWhere('history.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getCount();

    // Total general de atenciones
    const totalAtenciones = totalConsultas + totalNotes + totalHistories;

    // 5. Reposos Médicos y Días Otorgados
    const repososQb = this.consultaRepository.createQueryBuilder('c');
    this.applyProfileFilter(repososQb, user, 'c');
    const repososData = await repososQb
      .select('COUNT(*)', 'totalReposos')
      .addSelect('COALESCE(SUM(c.diasReposo), 0)', 'totalDias')
      .addSelect(
        `COUNT(CASE WHEN (
          (c.fechaFinReposo IS NOT NULL AND c.fechaFinReposo >= CURRENT_DATE AND (c.fechaInicioReposo IS NULL OR c.fechaInicioReposo <= CURRENT_DATE))
          OR
          (c.fechaFinReposo IS NULL AND (c.fecha + (COALESCE(c.diasReposo, 1) - 1) * INTERVAL '1 day')::date >= CURRENT_DATE AND c.fecha <= CURRENT_DATE)
        ) THEN 1 END)`,
        'repososActivos',
      )
      .andWhere('c.isActive = :isActive', { isActive: true })
      .andWhere('c.reposoMedico = :reposoMedico', { reposoMedico: true })
      .andWhere('c.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getRawOne();

    const totalReposos = parseInt(repososData?.totalReposos || '0', 10);
    const totalDiasReposo = parseInt(repososData?.totalDias || '0', 10);
    const repososActivosHoy = parseInt(repososData?.repososActivos || '0', 10);
    const repososCulminados = Math.max(0, totalReposos - repososActivosHoy);

    // 6. Doctores activos
    const doctorsQb = this.doctorRepository.createQueryBuilder('d');
    if (user?.organization?.id) {
      doctorsQb.andWhere('d.organization_id = :orgId', {
        orgId: user.organization.id,
      });
    }
    const totalDoctors = await doctorsQb
      .andWhere('d.isActive = :isActive', { isActive: true })
      .getCount();

    // 7. Citas en el período
    const appointmentsQb = this.appointmentRepository.createQueryBuilder('a');
    this.applyProfileFilter(appointmentsQb, user, 'a');
    const appointmentsData = await appointmentsQb
      .select('COUNT(*)', 'totalAppointments')
      .addSelect("COUNT(CASE WHEN a.status = 'COMPLETED' THEN 1 END)", 'completedAppointments')
      .andWhere('a.isActive = :isActive', { isActive: true })
      .andWhere('a.startTime BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getRawOne();

    const totalAppointments = parseInt(appointmentsData?.totalAppointments || '0', 10);
    const completedAppointments = parseInt(appointmentsData?.completedAppointments || '0', 10);
    const appointmentAttendanceRate =
      totalAppointments > 0
        ? parseFloat(((completedAppointments / totalAppointments) * 100).toFixed(1))
        : 100;

    return {
      totalPatients,
      titularesCount,
      beneficiariosCount,
      totalConsultations: totalAtenciones,
      totalConsultasDirectas: totalConsultas,
      totalNotes,
      totalHistories,
      totalReposos,
      totalDiasReposo,
      repososActivosHoy,
      repososCulminados,
      activeDoctors: totalDoctors,
      totalAppointments,
      dischargeRate: appointmentAttendanceRate,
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

    const specialtyMap: Record<string, number> = {};

    const normalizeSpecialty = (raw?: string): string => {
      if (!raw || !raw.trim()) return 'Medicina General';
      const clean = raw.trim();
      const upper = clean.toUpperCase();
      if (upper === 'HISTORIA BÁSICA' || upper === 'HISTORIA BASICA') {
        return 'Medicina General';
      }
      return clean
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    };

    // 1. Historias Clínicas creadas en el período
    const historyQb = this.clinicalHistoryRepository.createQueryBuilder('history');
    this.applyProfileFilter(historyQb, user, 'history');
    const histories = await historyQb
      .select('history.specialty', 'specialty')
      .addSelect('COUNT(*)', 'count')
      .andWhere('history.isActive = :isActive', { isActive: true })
      .andWhere('history.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('history.specialty')
      .getRawMany();

    histories.forEach((item) => {
      const spec = normalizeSpecialty(item.specialty);
      specialtyMap[spec] = (specialtyMap[spec] || 0) + parseInt(item.count, 10);
    });

    // 2. Consultas y Chequeos Diarios en el período
    const consultasQb = this.consultaRepository.createQueryBuilder('c')
      .leftJoin('c.doctor', 'd');
    this.applyProfileFilter(consultasQb, user, 'c');
    const consultas = await consultasQb
      .select('d.specialty', 'specialty')
      .addSelect('COUNT(*)', 'count')
      .andWhere('c.isActive = :isActive', { isActive: true })
      .andWhere('c.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('d.specialty')
      .getRawMany();

    consultas.forEach((item) => {
      const spec = normalizeSpecialty(item.specialty);
      specialtyMap[spec] = (specialtyMap[spec] || 0) + parseInt(item.count, 10);
    });

    // 3. Notas de Evolución en Historias Clínicas en el período
    const notesQb = this.noteRepository.createQueryBuilder('note')
      .leftJoin('note.clinicalHistory', 'ch');
    if (user?.organization?.id) {
      notesQb.innerJoin('ch.patient', 'np')
        .andWhere('np.organization_id = :orgId', {
          orgId: user.organization.id,
        });
    }
    const notes = await notesQb
      .select('ch.specialty', 'specialty')
      .addSelect('COUNT(*)', 'count')
      .andWhere('note.isActive = :isActive', { isActive: true })
      .andWhere('note.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('ch.specialty')
      .getRawMany();

    notes.forEach((item) => {
      const spec = normalizeSpecialty(item.specialty);
      specialtyMap[spec] = (specialtyMap[spec] || 0) + parseInt(item.count, 10);
    });

    return Object.entries(specialtyMap)
      .map(([specialty, count]) => ({ specialty, count }))
      .sort((a, b) => b.count - a.count);
  }

  async getPatientDemographics(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ) {
    const qb = this.patientRepository.createQueryBuilder('p');
    this.applyProfileFilter(qb, user, 'p');

    const patients = await qb
      .select(['p.birthDate', 'p.gender', 'p.patientType', 'p.gerencia'])
      .andWhere('p.isActive = :isActive', { isActive: true })
      .getMany();

    const genderStats = { male: 0, female: 0, other: 0 };
    const patientTypeStats = { titulares: 0, beneficiarios: 0 };
    const ageRanges = {
      '0-12': 0,
      '13-18': 0,
      '19-60': 0,
      '60+': 0,
    };

    const now = new Date();
    patients.forEach((p) => {
      // Gender stats
      const g = (p.gender as string)?.toUpperCase();
      if (g === Gender.MALE || g === 'M' || g === 'MALE') genderStats.male++;
      else if (g === Gender.FEMALE || g === 'F' || g === 'FEMALE') genderStats.female++;
      else genderStats.other++;

      // Patient type
      if (p.patientType === 'BENEFICIARIO') patientTypeStats.beneficiarios++;
      else patientTypeStats.titulares++;

      // Age stats
      if (p.birthDate) {
        const birth = new Date(p.birthDate);
        let age = now.getFullYear() - birth.getFullYear();
        const m = now.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
          age--;
        }
        if (age <= 12) ageRanges['0-12']++;
        else if (age <= 18) ageRanges['13-18']++;
        else if (age <= 60) ageRanges['19-60']++;
        else ageRanges['60+']++;
      }
    });

    return { gender: genderStats, ageRanges, patientType: patientTypeStats, total: patients.length };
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

    const gapTime = endDate.getTime() - startDate.getTime();
    const daysDiff = gapTime / (1000 * 3600 * 24);
    const isDaily = daysDiff <= 60;

    const dateFormat = isDaily ? 'YYYY-MM-DD' : 'YYYY-MM';

    // 1. Consultas diarias
    const consultasQb = this.consultaRepository.createQueryBuilder('c');
    this.applyProfileFilter(consultasQb, user, 'c');
    const consultasTrends = await consultasQb
      .select(`TO_CHAR(c.fecha, '${dateFormat}')`, 'date')
      .addSelect('COUNT(*)', 'count')
      .andWhere('c.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .andWhere('c.isActive = :isActive', { isActive: true })
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    // 2. Notas de evolución
    const notesQb = this.noteRepository.createQueryBuilder('note');
    this.applyProfileFilter(notesQb, user, 'note');
    const notesTrends = await notesQb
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

    // Unificar conteos por fecha
    const trendMap: Record<string, number> = {};
    consultasTrends.forEach((item) => {
      if (item.date) {
        trendMap[item.date] = (trendMap[item.date] || 0) + parseInt(item.count, 10);
      }
    });
    notesTrends.forEach((item) => {
      if (item.date) {
        trendMap[item.date] = (trendMap[item.date] || 0) + parseInt(item.count, 10);
      }
    });

    return Object.entries(trendMap)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getTopDiagnoses(
    timeframe?: string,
    startDateStr?: string,
    endDateStr?: string,
    user?: any,
  ): Promise<DiagInfo[]> {
    const { startDate, endDate } = this.getDates(
      timeframe,
      startDateStr,
      endDateStr,
    );

    const inferCategory = (name: string): string => {
      const upper = name.toUpperCase();
      if (upper.includes('HIPERTENSI') || upper.includes('CARDI') || upper.includes('ARRI') || upper.includes('CORONAR') || upper.includes('TENSION')) return 'Cardiovascular';
      if (upper.includes('RESPIRAT') || upper.includes('ASMA') || upper.includes('BRONQ') || upper.includes('GRIPA') || upper.includes('VIRAL') || upper.includes('FARING') || upper.includes('COVID') || upper.includes('TOS') || upper.includes('RINITIS') || upper.includes('PULMON')) return 'Respiratorio / Viral';
      if (upper.includes('LUMB') || upper.includes('DORSAL') || upper.includes('CERVICAL') || upper.includes('ESPALDA') || upper.includes('ARTICUL') || upper.includes('FRACTUR') || upper.includes('ESGUINCE') || upper.includes('TENDIN') || upper.includes('DOLOR MUSC') || upper.includes('COLUMNA') || upper.includes('TRAUMA') || upper.includes('DOLOR')) return 'Osteomuscular / Ocupacional';
      if (upper.includes('GASTR') || upper.includes('COLON') || upper.includes('DIARREA') || upper.includes('ABDOMIN') || upper.includes('COLITIS') || upper.includes('DIGEST') || upper.includes('ESTOMAG')) return 'Gastrointestinal';
      if (upper.includes('DIABET') || upper.includes('OBESIDAD') || upper.includes('TIROID') || upper.includes('METABOL') || upper.includes('COLESTEROL') || upper.includes('LIPID')) return 'Metabólico / Endocrino';
      if (upper.includes('CEFALEA') || upper.includes('MIGRA') || upper.includes('ESTRES') || upper.includes('ANSIEDAD') || upper.includes('VERTIGO') || upper.includes('NEURO')) return 'Neurológico / Psicoemocional';
      if (upper.includes('DERMAT') || upper.includes('PIEL') || upper.includes('ALERG') || upper.includes('PRURIT') || upper.includes('ECZEMA') || upper.includes('HONGOS')) return 'Dermatológico / Alérgico';
      if (upper.includes('URINAR') || upper.includes('RENAL') || upper.includes('INFECCION URIN')) return 'Genitourinario';
      if (upper.includes('RUTINA') || upper.includes('CONTROL') || upper.includes('SANO') || upper.includes('EVALUACION') || upper.includes('NORMAL')) return 'Medicina Preventiva';
      return 'Medicina General / Común';
    };

    const normalizeDiagnosis = (raw: string): string => {
      let text = raw.trim();
      // 1. Remover numeraciones y viñetas (ej. "1.- ", "1) ", "• ", "- ", "* ")
      text = text.replace(/^(\d+[\.\-\)]\s*|[\-\*•]\s*)/, '').trim();

      const upper = text.toUpperCase();

      // 2. Agrupación médica inteligente de patologías frecuentes
      if (
        upper.includes('SX VIRAL') ||
        upper.includes('SINDROME VIRAL') ||
        upper.includes('SÍNDROME VIRAL') ||
        upper.includes('CUADRO VIRAL') ||
        upper.includes('VIROSIS')
      ) {
        return 'Síndrome Viral';
      }
      if (
        upper.includes('ACV') ||
        upper.includes('CEREBROVASCULAR') ||
        upper.includes('ISQUEMICO CEREBRAL') ||
        upper.includes('ISQUÉMICO CEREBRAL') ||
        upper.includes('ICTUS')
      ) {
        return 'Accidente Cerebrovascular (ACV)';
      }
      if (upper.includes('HIPERTENS') || upper.includes('HTA')) {
        return 'Hipertensión Arterial';
      }
      if (
        upper.includes('DIABETES') ||
        upper.includes('DM2') ||
        upper.includes('DM TIPO')
      ) {
        return 'Diabetes Mellitus';
      }
      if (
        upper.startsWith('ANEMIA') ||
        upper.includes('SINDROME ANEMICO') ||
        upper.includes('SÍNDROME ANÉMICO')
      ) {
        return 'Anemia';
      }
      if (upper.includes('DERMATITIS')) {
        if (upper.includes('ALERGIC') || upper.includes('ALÉRGIC')) {
          return 'Dermatitis Alérgica';
        }
        if (upper.includes('CONTACTO')) {
          return 'Dermatitis por Contacto';
        }
        return 'Dermatitis';
      }
      if (upper.includes('SINUSITIS')) {
        return 'Sinusitis';
      }
      if (
        upper.includes('RECTIFICACION CERVICAL') ||
        upper.includes('RECTIFICACIÓN CERVICAL') ||
        upper.includes('CERVICALGIA')
      ) {
        return 'Rectificación Cervical / Cervicalgia';
      }
      if (
        upper.includes('RETENCION DE LIQUIDO') ||
        upper.includes('RETENCIÓN DE LÍQUIDO') ||
        upper.includes('EDEMA')
      ) {
        return 'Retención de Líquidos / Edema';
      }
      if (
        upper.includes('LUMBALGIA') ||
        upper.includes('LUMBOCIAT') ||
        upper.includes('DOLOR LUMBAR')
      ) {
        return 'Lumbalgia Mecánica';
      }
      if (
        upper.includes('FARINGOAMIGDALITIS') ||
        upper.includes('FARINGITIS') ||
        upper.includes('AMIGDALITIS')
      ) {
        return 'Faringoamigdalitis';
      }
      if (
        upper.includes('INFECCION URINARIA') ||
        upper.includes('ITU') ||
        upper.includes('IVU')
      ) {
        return 'Infección Urinaria (ITU)';
      }
      if (
        upper.includes('CEFALEA') ||
        upper.includes('MIGRAÑA') ||
        upper.includes('MIGRANA')
      ) {
        return 'Cefalea / Migraña';
      }
      if (upper.includes('GASTRITIS') || upper.includes('DISPEPSIA')) {
        return 'Gastritis / Dispepsia';
      }
      if (
        upper.includes('RINOFARINGITIS') ||
        upper.includes('CATARRO') ||
        upper.includes('RESFRIADO') ||
        upper.includes('GRIPE')
      ) {
        return 'Rinofaringitis Aguda (Gripe)';
      }
      if (
        upper.includes('CONTROL') ||
        upper.includes('SANO') ||
        upper.includes('RUTINA') ||
        upper.includes('CHEQUEO')
      ) {
        return 'Control Médico Preventivo';
      }

      // Si no coincide con patología común, formatear texto limpio en Title Case
      if (text.length > 40) {
        text = text.substring(0, 38) + '...';
      }

      return text
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    };

    const diagMap: Record<string, DiagInfo> = {};

    const registerDiagnosis = (
      rawName: string,
      hasReposo: boolean = false,
      diasReposo: number = 0,
    ) => {
      if (!rawName || rawName.trim().length < 2) return;
      const normalized = normalizeDiagnosis(rawName);
      if (!diagMap[normalized]) {
        diagMap[normalized] = {
          name: normalized,
          count: 0,
          repososCount: 0,
          totalDiasReposo: 0,
          category: inferCategory(normalized),
        };
      }
      diagMap[normalized].count += 1;
      if (hasReposo) {
        diagMap[normalized].repososCount += 1;
        diagMap[normalized].totalDiasReposo += diasReposo;
      }
    };

    // 1. Diagnósticos desde ConsultaEntity
    const consultasQb = this.consultaRepository.createQueryBuilder('c');
    this.applyProfileFilter(consultasQb, user, 'c');
    const consultasDiags = await consultasQb
      .select([
        'c.diagnostico',
        'c.diagnosticosSecundarios',
        'c.reposoMedico',
        'c.diasReposo',
      ])
      .andWhere(
        '(c.diagnostico IS NOT NULL OR c.diagnosticosSecundarios IS NOT NULL)',
      )
      .andWhere('c.isActive = :isActive', { isActive: true })
      .andWhere('c.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getMany();

    consultasDiags.forEach((c) => {
      if (c.diagnostico) {
        registerDiagnosis(c.diagnostico, c.reposoMedico, c.diasReposo || 0);
      }
      if (Array.isArray(c.diagnosticosSecundarios)) {
        c.diagnosticosSecundarios.forEach((d) => {
          registerDiagnosis(d);
        });
      }
    });

    // 2. Diagnósticos desde ClinicalHistoryEntity
    const historyQb = this.clinicalHistoryRepository.createQueryBuilder('history');
    this.applyProfileFilter(historyQb, user, 'history');
    const rawData = await historyQb
      .select('history.diagnosticos', 'diagnosticos')
      .andWhere('history.diagnosticos IS NOT NULL')
      .andWhere('history.isActive = :isActive', { isActive: true })
      .andWhere('history.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getRawMany();

    rawData.forEach((row) => {
      const diags = Array.isArray(row.diagnosticos)
        ? row.diagnosticos
        : typeof row.diagnosticos === 'string'
          ? row.diagnosticos.split(',')
          : [];

      diags.forEach((d: string) => {
        registerDiagnosis(d);
      });
    });

    // 3. Diagnósticos desde ClinicalHistoryNoteEntity (Notas de evolución)
    const notesQb = this.noteRepository.createQueryBuilder('note');
    if (user?.organization?.id) {
      notesQb
        .innerJoin('note.clinicalHistory', 'n_ch')
        .innerJoin('n_ch.patient', 'n_p')
        .andWhere('n_p.organization_id = :orgId', {
          orgId: user.organization.id,
        });
    }
    const notesDiags = await notesQb
      .select('note.diagnostico', 'diagnostico')
      .andWhere('note.diagnostico IS NOT NULL')
      .andWhere('note.isActive = :isActive', { isActive: true })
      .andWhere('note.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getRawMany();

    notesDiags.forEach((row) => {
      if (row.diagnostico) {
        registerDiagnosis(row.diagnostico);
      }
    });

    return Object.values(diagMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  }

  async getGerenciasDistribution(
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

    // Atenciones por gerencia desde ConsultaEntity cruzada con PatientEntity
    const consultasQb = this.consultaRepository.createQueryBuilder('c');
    this.applyProfileFilter(consultasQb, user, 'c');
    const result = await consultasQb
      .innerJoin('c.patient', 'p')
      .select("COALESCE(NULLIF(TRIM(p.gerencia), ''), 'Sin Gerencia Asignada')", 'gerencia')
      .addSelect('COUNT(*)', 'totalConsultas')
      .addSelect("COUNT(CASE WHEN c.reposoMedico = true THEN 1 END)", 'totalReposos')
      .addSelect(
        `COUNT(CASE WHEN c.reposoMedico = true AND (
          (c.fechaFinReposo IS NOT NULL AND c.fechaFinReposo >= CURRENT_DATE AND (c.fechaInicioReposo IS NULL OR c.fechaInicioReposo <= CURRENT_DATE))
          OR
          (c.fechaFinReposo IS NULL AND (c.fecha + (COALESCE(c.diasReposo, 1) - 1) * INTERVAL '1 day')::date >= CURRENT_DATE AND c.fecha <= CURRENT_DATE)
        ) THEN 1 END)`,
        'repososActivos',
      )
      .addSelect("COALESCE(SUM(c.diasReposo), 0)", 'totalDiasReposo')
      .andWhere('c.isActive = :isActive', { isActive: true })
      .andWhere('c.fecha BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('gerencia')
      .orderBy('"totalConsultas"', 'DESC')
      .getRawMany();

    return result.map((r) => {
      const totalReposos = parseInt(r.totalReposos || '0', 10);
      const repososActivos = parseInt(r.repososActivos || '0', 10);
      return {
        gerencia: r.gerencia,
        totalConsultas: parseInt(r.totalConsultas || '0', 10),
        totalReposos,
        repososActivos,
        repososCulminados: Math.max(0, totalReposos - repososActivos),
        totalDiasReposo: parseInt(r.totalDiasReposo || '0', 10),
      };
    });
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

    const orderedDays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const orderedByDayArray = orderedDays.map(d => byDayArray.find(item => item.day === d));

    return { statusStats, byDay: orderedByDayArray, total: appointments.length };
  }
}
