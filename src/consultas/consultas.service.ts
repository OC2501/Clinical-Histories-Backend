import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultaEntity } from './entities/consulta.entity';
import { CreateConsultaDto } from './dto/create-consulta.dto';
import { UpdateConsultaDto } from './dto/update-consulta.dto';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { UserPayload } from '../common/types/users';
import { OrganizationRole, SystemRole } from '../common/enums/roles';
import { ManagerError } from '../common/errors/manager.error';
import { DoctorService } from '../doctor/doctor.service';
import { DoctorEntity } from '../doctor/entities/doctor.entity';
import { PatientService } from '../patient/patient.service';
import { UsersService } from '../users/users.service';
import { UserEntity } from '../users/entities/user.entity';

@Injectable()
export class ConsultasService {
  constructor(
    @InjectRepository(ConsultaEntity)
    private readonly consultaRepository: Repository<ConsultaEntity>,
    private readonly doctorService: DoctorService,
    private readonly patientService: PatientService,
    private readonly usersService: UsersService,
  ) {}

  private normalizeDateStr(dateVal: any): string | undefined {
    if (!dateVal) return undefined;
    if (typeof dateVal === 'string') {
      const clean = dateVal.trim();
      const match = clean.match(/^(\d{4}-\d{2}-\d{2})/);
      if (match) return match[1];
    }
    if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
      const y = dateVal.getFullYear();
      const m = String(dateVal.getMonth() + 1).padStart(2, '0');
      const d = String(dateVal.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return dateVal;
  }

  async create(createConsultaDto: CreateConsultaDto, authUserId: string) {
    const { patientId, doctorId, nurseId, ...rest } = createConsultaDto;

    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Usuario no encontrado.',
        });
      }

      // Si el usuario autenticado es doctor, usamos su perfil directamente
      const doctorProfile = user.doctorProfile;
      let finalDoctorId = doctorId;
      if (doctorProfile) {
        finalDoctorId = doctorProfile.id;
      }

      let doctor: DoctorEntity | undefined = undefined;
      let nurse: UserEntity | undefined = undefined;

      if (finalDoctorId) {
        doctor = await this.doctorService.findOne(
          finalDoctorId,
          user as unknown as UserPayload,
        );
      } else {
        // Si no hay doctor asignado, verificar si se indicó enfermera o si el usuario es enfermera
        let finalNurseId = nurseId;
        if (!finalNurseId && user.organizationRole === OrganizationRole.NURSE) {
          finalNurseId = user.id;
        }

        if (finalNurseId) {
          nurse = await this.usersService.findOne(finalNurseId);
        }
      }

      // Validar paciente
      const patient = await this.patientService.findOne(
        patientId,
        user as unknown as UserPayload,
      );
      if (!patient) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Paciente no encontrado.',
        });
      }

      // Organización asignada (heredada del paciente o del usuario)
      const organization = patient.organization || user['organization'];

      const nuevaConsulta = this.consultaRepository.create({
        ...rest,
        fecha: this.normalizeDateStr(rest.fecha) as any,
        fechaInicioReposo: this.normalizeDateStr(rest.fechaInicioReposo) as any,
        fechaFinReposo: this.normalizeDateStr(rest.fechaFinReposo) as any,
        proximoControl: this.normalizeDateStr(rest.proximoControl) as any,
        patient,
        doctor,
        nurse,
        createdBy: user,
        organization,
      });

      return await this.consultaRepository.save(nuevaConsulta);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const {
      page = 1,
      limit = 10,
      search,
      gender,
      gerencia,
      tipoConsulta,
      startDate,
      endDate,
    } = paginationDto;
    const skip = (page - 1) * limit;
    const { id: userId, systemRole, organizationRole } = user;

    try {
      const qb = this.consultaRepository
        .createQueryBuilder('consulta')
        .where('consulta.isActive = :isActive', { isActive: true })
        .leftJoinAndSelect('consulta.patient', 'patient')
        .leftJoinAndSelect('patient.titular', 'titular')
        .leftJoinAndSelect('consulta.doctor', 'doctor')
        .leftJoinAndSelect('doctor.user', 'doctorUser')
        .leftJoinAndSelect('consulta.nurse', 'nurse')
        .leftJoinAndSelect('consulta.createdBy', 'createdBy')
        .leftJoinAndSelect('consulta.organization', 'organization');

      // 1. Búsqueda por texto (Nombre paciente, Cédula, Diagnóstico, Motivo, Médico, Enfermera)
      if (search) {
        const words = search.toLowerCase().trim().split(/\s+/);
        words.forEach((word, idx) => {
          const pattern = `%${word}%`;
          qb.andWhere(
            `(LOWER(patient.firstName) LIKE :word_${idx} OR LOWER(patient.lastName) LIKE :word_${idx} OR LOWER(patient.identificationNumber) LIKE :word_${idx} OR LOWER(consulta.motivoConsulta) LIKE :word_${idx} OR LOWER(consulta.diagnostico) LIKE :word_${idx} OR LOWER(doctorUser.name) LIKE :word_${idx} OR LOWER(nurse.name) LIKE :word_${idx})`,
            { [`word_${idx}`]: pattern },
          );
        });
      }

      // 2. Filtros adicionales
      if (gender) {
        qb.andWhere('patient.gender = :gender', { gender });
      }

      if (gerencia) {
        qb.andWhere('(patient.gerencia = :gerencia OR titular.gerencia = :gerencia)', { gerencia });
      }

      if (tipoConsulta && tipoConsulta !== 'ALL') {
        qb.andWhere('consulta.tipoConsulta = :tipoConsulta', { tipoConsulta });
      }

      // 2.1. Filtro por Rango de Fechas
      if (startDate && endDate) {
        qb.andWhere('consulta.fecha BETWEEN :startDate AND :endDate', {
          startDate,
          endDate,
        });
      } else if (startDate) {
        qb.andWhere('consulta.fecha >= :startDate', { startDate });
      } else if (endDate) {
        qb.andWhere('consulta.fecha <= :endDate', { endDate });
      }

      // 3. Multi-tenant (Toda la organización comparte acceso)
      if (systemRole !== SystemRole.SUPERADMIN && user['organization']?.id) {
        qb.andWhere('consulta.organization_id = :orgId', {
          orgId: user['organization'].id,
        });
      }

      qb.orderBy('consulta.fecha', 'DESC').addOrderBy('consulta.createdAt', 'DESC');

      const [data, total] = await qb.take(limit).skip(skip).getManyAndCount();
      const lastPage = Math.ceil(total / limit);

      return {
        data,
        total,
        page: Number(page),
        limit: Number(limit),
        lastPage,
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findOne(id: string, user: UserPayload) {
    try {
      const qb = this.consultaRepository
        .createQueryBuilder('consulta')
        .where('consulta.id = :id AND consulta.isActive = :isActive', {
          id,
          isActive: true,
        })
        .leftJoinAndSelect('consulta.patient', 'patient')
        .leftJoinAndSelect('patient.titular', 'titular')
        .leftJoinAndSelect('consulta.doctor', 'doctor')
        .leftJoinAndSelect('doctor.user', 'doctorUser')
        .leftJoinAndSelect('consulta.nurse', 'nurse')
        .leftJoinAndSelect('consulta.createdBy', 'createdBy')
        .leftJoinAndSelect('consulta.organization', 'organization');

      if (user.systemRole !== SystemRole.SUPERADMIN && user['organization']?.id) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization'].id,
        });
      }

      const consulta = await qb.getOne();

      if (!consulta) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: `Consulta con ID ${id} no encontrada.`,
        });
      }

      return consulta;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(id: string, updateConsultaDto: UpdateConsultaDto, user: UserPayload) {
    const { patientId, doctorId, nurseId, ...rest } = updateConsultaDto;
    try {
      const consulta = await this.findOne(id, user);

      if (patientId && patientId !== consulta.patient?.id) {
        const patient = await this.patientService.findOne(patientId, user);
        if (patient) consulta.patient = patient;
      }

      if (doctorId !== undefined) {
        if (doctorId) {
          const doctor = await this.doctorService.findOne(doctorId, user);
          if (doctor) {
            consulta.doctor = doctor;
            consulta.nurse = null as any;
          }
        } else {
          consulta.doctor = null as any;
        }
      }

      if (nurseId !== undefined) {
        if (nurseId) {
          const nurse = await this.usersService.findOne(nurseId);
          if (nurse) {
            consulta.nurse = nurse;
            consulta.doctor = null as any;
          }
        } else {
          consulta.nurse = null as any;
        }
      }

      if (rest.fecha) rest.fecha = this.normalizeDateStr(rest.fecha) as any;
      if (rest.fechaInicioReposo) rest.fechaInicioReposo = this.normalizeDateStr(rest.fechaInicioReposo) as any;
      if (rest.fechaFinReposo) rest.fechaFinReposo = this.normalizeDateStr(rest.fechaFinReposo) as any;
      if (rest.proximoControl) rest.proximoControl = this.normalizeDateStr(rest.proximoControl) as any;

      Object.assign(consulta, rest);

      return await this.consultaRepository.save(consulta);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      const consulta = await this.findOne(id, user);
      consulta.isActive = false;
      await this.consultaRepository.save(consulta);

      return {
        message: 'Consulta eliminada satisfactoriamente.',
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async getStats(user: UserPayload) {
    const { id: userId, systemRole, organizationRole } = user;
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;
      const firstDayMonth = `${year}-${month}-01`;

      const qb = this.consultaRepository
        .createQueryBuilder('c')
        .where('c.isActive = :isActive', { isActive: true });

      if (systemRole !== SystemRole.SUPERADMIN && user['organization']?.id) {
        qb.andWhere('c.organization_id = :orgId', {
          orgId: user['organization'].id,
        });
      }

      qb.select(`
        COUNT(*)::int AS "totalAtenciones",
        COUNT(*) FILTER (WHERE c.fecha = :today)::int AS "totalHoy",
        COUNT(*) FILTER (WHERE c.reposo_medico = true)::int AS "totalReposos",
        COALESCE(SUM(c.dias_reposo) FILTER (WHERE c.reposo_medico = true), 0)::int AS "totalDiasReposo",
        COUNT(*) FILTER (
          WHERE c.reposo_medico = true AND (
            (c.fecha_fin_reposo IS NOT NULL AND c.fecha_fin_reposo > COALESCE(c.fecha_inicio_reposo, c.fecha) AND c.fecha_fin_reposo >= :todayDate AND COALESCE(c.fecha_inicio_reposo, c.fecha) <= :todayDate)
            OR
            ((c.fecha_fin_reposo IS NULL OR c.fecha_fin_reposo <= COALESCE(c.fecha_inicio_reposo, c.fecha)) AND COALESCE(c.fecha_inicio_reposo, c.fecha) <= :todayDate AND (COALESCE(c.fecha_inicio_reposo, c.fecha) + COALESCE(c.dias_reposo, 1) * INTERVAL '1 day')::date >= :todayDate::date)
          )
        )::int AS "totalRepososActivosHoy",
        COUNT(*) FILTER (WHERE c.fecha >= :firstDayMonth)::int AS "totalMes"
      `);

      qb.setParameters({
        today: todayStr,
        todayDate: todayStr,
        firstDayMonth,
      });

      const raw = await qb.getRawOne();

      const totalAtenciones = Number(raw?.totalAtenciones || 0);
      const totalHoy = Number(raw?.totalHoy || 0);
      const totalReposos = Number(raw?.totalReposos || 0);
      const totalDiasReposo = Number(raw?.totalDiasReposo || 0);
      const totalRepososActivosHoy = Number(raw?.totalRepososActivosHoy || 0);
      const totalMes = Number(raw?.totalMes || 0);

      const currentDayNumber = Math.max(1, now.getDate());
      const promedioDiario =
        totalMes > 0 ? Number((totalMes / currentDayNumber).toFixed(1)) : 0;

      return {
        totalHoy,
        totalAtenciones,
        totalReposos,
        totalDiasReposo,
        totalRepososActivosHoy,
        totalMes,
        promedioDiario,
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
