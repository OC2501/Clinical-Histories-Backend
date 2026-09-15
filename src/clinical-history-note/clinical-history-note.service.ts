import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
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
import { PatientService } from 'src/patient/patient.service';
import { PatientStatus } from 'src/common/enums/patient-status';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

@Injectable()
export class ClinicalHistoryNoteService {
  private readonly logger = new Logger(ClinicalHistoryNoteService.name);

  constructor(
    @InjectRepository(ClinicalHistoryNoteEntity)
    private readonly clinicalHistoryNoteRepository: Repository<ClinicalHistoryNoteEntity>,
    @Inject(forwardRef(() => ClinicalHistoryService))
    private readonly clinicalHistoryService: ClinicalHistoryService,
    private readonly usersService: UsersService,
    private readonly auditoriasService: AuditoriasService,
    private readonly appointmentService: AppointmentService,
    @InjectRepository(PatientEntity)
    private readonly patientRepository: Repository<PatientEntity>,
    @Inject(forwardRef(() => PatientService))
    private readonly patientService: PatientService,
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

      // 3. Sincronización de Exámenes Complementarios con el Paciente
      if (
        clinicalHistory?.patient?.id &&
        rest.documents &&
        Array.isArray(rest.documents) &&
        rest.documents.length > 0
      ) {
        await this.syncDocumentsWithPatient(
          clinicalHistory.patient.id,
          clinicalHistoryNote.id,
          clinicalHistory.id,
          clinicalHistory.specialty,
          clinicalHistoryNote.fecha,
          rest.documents,
          user,
        );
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
        .leftJoinAndSelect('doctor.user', 'user_alias');

      if (paginationDto.search) {
        const words = paginationDto.search.toLowerCase().trim().split(/\s+/);
        words.forEach((word, idx) => {
          const pattern = `%${word}%`;
          qb.andWhere(
            `(LOWER(patient.firstName) LIKE :word_${idx} OR LOWER(patient.lastName) LIKE :word_${idx} OR LOWER(patient.identificationNumber) LIKE :word_${idx} OR LOWER(clinicalHistoryNote.subjetivo) LIKE :word_${idx})`,
            { [`word_${idx}`]: pattern },
          );
        });
      }

      if (paginationDto.gender) {
        qb.andWhere('patient.gender = :gender', { gender: paginationDto.gender });
      }

      if (paginationDto.gerencia) {
        qb.andWhere('patient.gerencia = :gerencia', { gerencia: paginationDto.gerencia });
      }

      // Filtrado por organización (vía paciente)
      if (systemRole !== SystemRole.SUPERADMIN && user['organization']?.id) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization'].id,
        });
      }

      const [data, total] = await qb.take(limit).skip(skip).getManyAndCount();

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

      const updatedNote = await this.findOne(id, user);

      // Sincronizar documentos con el perfil del paciente si vinieron en el DTO
      if (
        updateClinicalHistoryNoteDto.documents !== undefined &&
        updatedNote?.clinicalHistory?.patient?.id
      ) {
        await this.syncDocumentsWithPatient(
          updatedNote.clinicalHistory.patient.id,
          updatedNote.id,
          updatedNote.clinicalHistory.id,
          updatedNote.clinicalHistory.specialty,
          updatedNote.fecha,
          updateClinicalHistoryNoteDto.documents || [],
          user,
        );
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

      return updatedNote;
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async updateDocuments(
    id: string,
    documents: any[],
    user: UserPayload,
  ) {
    try {
      const note = await this.findOne(id, user);

      await this.clinicalHistoryNoteRepository.update(
        { id, isActive: true },
        { documents: documents || [] } as any,
      );

      const clinicalHistory = note.clinicalHistory;
      const patientId = clinicalHistory?.patient?.id;
      if (patientId) {
        await this.syncDocumentsWithPatient(
          patientId,
          note.id,
          clinicalHistory.id,
          clinicalHistory.specialty,
          note.fecha,
          documents || [],
          user,
        );
      }

      return await this.findOne(id, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  private async syncDocumentsWithPatient(
    patientId: string,
    noteId: string,
    historyId: string,
    specialty: string,
    fecha: any,
    noteDocuments: any[],
    user: UserPayload,
  ) {
    try {
      const patient = await this.patientService.findOne(patientId, user);
      if (!patient) return;

      const dateStr = fecha
        ? typeof fecha === 'string'
          ? fecha.split('T')[0]
          : new Date(fecha).toISOString().split('T')[0]
        : '';

      // Filtrar documentos previos que pertenecían a esta nota
      const currentPatientDocs = (Array.isArray(patient.documents) ? patient.documents : [])
        .filter((d: any) => d && typeof d === 'object' && d.noteId !== noteId);

      // Enriquecer los documentos con los datos de la nota e historia
      const enrichedNoteDocs = (Array.isArray(noteDocuments) ? noteDocuments : []).map((doc: any) => ({
        ...doc,
        noteId,
        noteDate: dateStr,
        clinicalHistoryId: historyId,
        clinicalHistorySpecialty: specialty,
      }));

      const updatedPatientDocs = [...currentPatientDocs, ...enrichedNoteDocs];
      await this.patientService.updateDocuments(patientId, updatedPatientDocs, user);
    } catch (err) {
      this.logger.error('Error synchronizing note documents to patient:', err);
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

      // Remover documentos de esta nota del paciente
      if (note?.clinicalHistory?.patient?.id) {
        await this.syncDocumentsWithPatient(
          note.clinicalHistory.patient.id,
          note.id,
          note.clinicalHistory.id,
          note.clinicalHistory.specialty,
          note.fecha,
          [],
          user,
        );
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
