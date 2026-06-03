import { Injectable, Logger } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClinicalHistoryNoteEntity } from './entities/clinical-history-note.entity';
import { ClinicalHistoryService } from 'src/clinical-history/clinical-history.service';
import { CreateClinicalHistoryNoteDto } from './dto/create-clinical-history-note.dto';
import { UpdateClinicalHistoryNoteDto } from './dto/update-clinical-history-note.dto';
import { UsersService } from 'src/users/users.service';
import { AuditoriasService } from 'src/auditorias/auditorias.service';
import { AppointmentService } from 'src/appointment/appointment.service';
import { PatientEntity } from 'src/patient/entities/patient.entity';
import { PatientStatus } from 'src/common/enums/patient-status';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

@Injectable()
export class ClinicalHistoryNoteService {
  private readonly logger = new Logger(ClinicalHistoryNoteService.name);

  constructor(
    @InjectRepository(ClinicalHistoryNoteEntity)
    private readonly clinicalHistoryNoteRepository: Repository<ClinicalHistoryNoteEntity>,
    private readonly clinicalHistoryService: ClinicalHistoryService,
    private readonly usersService: UsersService,
    private readonly auditoriasService: AuditoriasService,
    private readonly appointmentService: AppointmentService,
    @InjectRepository(PatientEntity)
    private readonly patientRepository: Repository<PatientEntity>,
  ) {}

  async create(
    createClinicalHistoryNoteDto: CreateClinicalHistoryNoteDto,
    user: UserPayload,
  ) {
    const { clinicalHistoryId, ...rest } = createClinicalHistoryNoteDto;
    try {
      const clinicalHistory = await this.clinicalHistoryService.findOne(
        clinicalHistoryId,
        user,
      );
      if (!clinicalHistory) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history not found!',
        });
      }

      const clinicalHistoryNote = await this.clinicalHistoryNoteRepository.save(
        {
          ...rest,
          clinicalHistory,
        },
      );

      if (!clinicalHistoryNote) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Clinical history not created!',
        });
      }

      // 1. Manejo de Cita Automática
      if (rest.proximaCita && rest.horaCita && rest.consultingRoomId) {
        try {
          // Combinar fecha y hora
          const [hours, minutes] = rest.horaCita.split(':').map(Number);
          const start = new Date(rest.proximaCita);
          start.setHours(hours, minutes, 0, 0);

          const end = new Date(start);
          end.setMinutes(end.getMinutes() + 30); // Duración estándar 30 min

          await this.appointmentService.create(
            {
              patientId: clinicalHistory.patient.id,
              doctorId: clinicalHistory.doctor.id,
              consultingRoomId: rest.consultingRoomId,
              startTime: start,
              endTime: end,
              reason: 'Cita de seguimiento (Automática)',
            },
            user.id,
          );
        } catch (error) {
          this.logger.warn(`Error al crear cita automática (no bloqueante): ${error?.message}`);
          // No lanzamos error para no interrumpir el guardado de la nota
        }
      }

      // 2. Manejo de Alta Médica
      if (rest.isDischarge) {
        await this.patientRepository.update(clinicalHistory.patient.id, {
          status: PatientStatus.DISCHARGED,
        });
      }

      // Registro de Auditoría
      const fullUser = await this.usersService.findOne(user.id);
      if (
        fullUser &&
        clinicalHistoryNote &&
        !Array.isArray(clinicalHistoryNote)
      ) {
        await this.auditoriasService.record(
          fullUser,
          fullUser.organization,
          'CREATE',
          'NOTA_EVOLUCION',
          clinicalHistoryNote.id,
          `Se agregó una nueva nota de evolución a la historia clínica de ${clinicalHistory.patient.firstName} ${clinicalHistory.patient.lastName}`,
        );
      }

      return clinicalHistoryNote;
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { id: userId, systemRole, organizationRole } = user;
    const isAdmin =
      systemRole === SystemRole.SUPERADMIN ||
      organizationRole === OrganizationRole.ADMIN ||
      organizationRole === OrganizationRole.OWNER;

    try {
      const qb = this.clinicalHistoryNoteRepository
        .createQueryBuilder('clinicalHistoryNote')
        .where({ isActive: true })
        .leftJoinAndSelect(
          'clinicalHistoryNote.clinicalHistory',
          'clinicalHistory',
        )
        .leftJoinAndSelect('clinicalHistory.doctor', 'doctor')
        .leftJoinAndSelect('clinicalHistory.patient', 'patient')
        .leftJoinAndSelect('doctor.user', 'user_alias')
        .take(limit)
        .skip(skip);

      if (!isAdmin) {
        qb.andWhere('user_alias.id = :userId', { userId });
      }

      const [data, total] = await qb.getManyAndCount();

      const dataWithDetails = data.map((note) => ({
        ...note,
        doctor: note.clinicalHistory?.doctor,
        patient: note.clinicalHistory?.patient,
      }));

      const lastPage = Math.ceil(total / limit);

      return {
        data: dataWithDetails,
        total,
        page,
        limit,
        lastPage,
      };
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async findOne(id: string, user: UserPayload) {
    const { id: userId, systemRole, organizationRole } = user;
    const isAdmin =
      systemRole === SystemRole.SUPERADMIN ||
      organizationRole === OrganizationRole.ADMIN ||
      organizationRole === OrganizationRole.OWNER;
    try {
      const qb = this.clinicalHistoryNoteRepository
        .createQueryBuilder('clinicalHistoryNote')
        .where({ id, isActive: true })
        .leftJoinAndSelect(
          'clinicalHistoryNote.clinicalHistory',
          'clinicalHistory',
        )
        .leftJoinAndSelect('clinicalHistory.doctor', 'doctor')
        .leftJoinAndSelect('clinicalHistory.patient', 'patient')
        .leftJoinAndSelect('doctor.user', 'user_alias');

      if (!isAdmin) {
        qb.andWhere('user_alias.id = :userId', { userId });
      }

      const clinicalHistoryNote = await qb.getOne();

      if (!clinicalHistoryNote) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history note not found',
        });
      }

      return {
        ...clinicalHistoryNote,
        doctor: clinicalHistoryNote.clinicalHistory?.doctor,
        patient: clinicalHistoryNote.clinicalHistory?.patient,
      };
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateClinicalHistoryNoteDto: UpdateClinicalHistoryNoteDto,
    user: UserPayload,
  ) {
    try {
      await this.findOne(id, user);

      const result = await this.clinicalHistoryNoteRepository.update(
        { id, isActive: true },
        updateClinicalHistoryNoteDto,
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history note not found',
        });
      }

      // Registro de Auditoría
      const fullUser = await this.usersService.findOne(user.id);
      if (fullUser) {
        await this.auditoriasService.record(
          fullUser,
          fullUser.organization,
          'UPDATE',
          'NOTA_EVOLUCION',
          id,
          `Se actualizó una nota de evolución en la historia clínica`,
        );
      }

      return await this.findOne(id, user);
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      const note = await this.findOne(id, user);

      const result = await this.clinicalHistoryNoteRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history note not found',
        });
      }

      // Registro de Auditoría
      const fullUser = await this.usersService.findOne(user.id);
      if (fullUser) {
        await this.auditoriasService.record(
          fullUser,
          fullUser.organization,
          'DELETE',
          'NOTA_EVOLUCION',
          id,
          `Se eliminó una nota de evolución`,
        );
      }

      return { ...note, isActive: false };
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }
}
