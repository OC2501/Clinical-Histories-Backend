import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PatientEntity } from './entities/patient.entity';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { DoctorEntity } from 'src/doctor/entities/doctor.entity';
import { DoctorService } from 'src/doctor/doctor.service';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';
import { AuditoriasService } from 'src/auditorias/auditorias.service';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(PatientEntity)
    private readonly patientRepository: Repository<PatientEntity>,
    private readonly doctorService: DoctorService,
    private readonly usersService: UsersService,
    private readonly auditoriasService: AuditoriasService,
  ) {}

  async create(createPatientDto: CreatePatientDto, authUserId: string) {
    const { doctorId, ...rest } = createPatientDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      // LÓGICA DE SEGURIDAD MEJORADA:
      // 1. Si el usuario es Doctor, se asigna a sí mismo automáticamente.
      // 2. Si NO es Doctor (Admin/Secretaria), puede asignar manualmente.
      const doctorProfile = user.doctorProfile;
      let doctor: DoctorEntity | undefined = undefined;

      if (doctorProfile) {
        doctor = doctorProfile;
      } else if (doctorId) {
        doctor = await this.doctorService.findOne(doctorId);
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found!',
          });
        }
      }
      const entity = this.patientRepository.create({
        ...rest,
        createdBy: { id: authUserId },
        organization: user.organization,
        ...(doctor ? { doctor } : {}),
      } as any);

      const patient = (await this.patientRepository.save(
        entity,
      )) as unknown as PatientEntity;

      if (!patient) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Patient not created!',
        });
      }

      if (patient) {
        await this.auditoriasService.record(
          user,
          user.organization,
          'CREATE',
          'PACIENTE',
          patient.id,
          `Se registró al paciente ${patient.firstName} ${patient.lastName}`,
        );
      }

      return patient;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { id: userId, systemRole, organizationRole } = user;

    try {
      const qb = this.patientRepository.createQueryBuilder('patient');

      qb.where({ isActive: true })
        .leftJoinAndSelect('patient.createdBy', 'createdBy_alias')
        .leftJoinAndSelect('patient.doctor', 'doctor_alias')
        .leftJoinAndSelect('doctor_alias.user', 'doctor_user')
        .leftJoinAndSelect('patient.clinicalHistories', 'clinicalHistories')
        .leftJoinAndSelect('clinicalHistories.doctor', 'ch_doctor')
        .leftJoinAndSelect('ch_doctor.user', 'ch_user')
        .leftJoinAndSelect('patient.appointments', 'appointments');

      // 1. Filtrado por organización (Obligatorio para todos excepto SUPERADMIN)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Si NO es admin de la organización, aplicamos reglas de visibilidad adicionales
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        // Obtenemos el perfil del doctor si el usuario lo tiene
        const doctorProfile = await this.doctorService.DoctorRepository.findOne(
          {
            where: { user: { id: userId }, isActive: true },
          },
        );

        if (doctorProfile) {
          // El doctor ve lo que creó O lo que tiene asignado
          qb.andWhere(
            '(patient.createdBy.id = :userId OR patient.doctor.id = :doctorId)',
            { userId, doctorId: doctorProfile.id },
          );
        } else {
          // Si no es doctor, solo ve lo que creó (ej. Secretaria)
          qb.andWhere('patient.createdBy.id = :userId', { userId });
        }
      }

      const [data, total] = await qb.take(limit).skip(skip).getManyAndCount();

      const lastPage = Math.ceil(total / limit);

      return {
        data,
        total,
        page,
        limit,
        lastPage,
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findOne(id: string, user: UserPayload) {
    const { id: userId, systemRole, organizationRole } = user;
    try {
      const qb = this.patientRepository
        .createQueryBuilder('patient')
        .leftJoinAndSelect('patient.createdBy', 'createdBy_alias')
        .leftJoinAndSelect('patient.doctor', 'doctor_alias')
        .leftJoinAndSelect('doctor_alias.user', 'doctor_user')
        .leftJoinAndSelect('patient.clinicalHistories', 'clinicalHistories')
        .leftJoinAndSelect('clinicalHistories.doctor', 'ch_doctor_info')
        .leftJoinAndSelect('ch_doctor_info.user', 'ch_user_info')
        .leftJoinAndSelect('patient.appointments', 'appointments')
        .where('patient.id = :id AND patient.isActive = :isActive', {
          id,
          isActive: true,
        });

      // 1. Filtrado por organización (vía paciente)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        const doctorProfile = await this.doctorService.DoctorRepository.findOne(
          {
            where: { user: { id: userId }, isActive: true },
          },
        );

        if (doctorProfile) {
          qb.andWhere(
            '(patient.createdBy.id = :userId OR patient.doctor.id = :doctorId)',
            { userId, doctorId: doctorProfile.id },
          );
        } else {
          qb.andWhere('patient.createdBy.id = :userId', { userId });
        }
      }

      const patient = await qb.getOne();

      if (!patient) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      return patient;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updatePatientDto: UpdatePatientDto,
    user: UserPayload,
  ) {
    const { doctorId, ...rest } = updatePatientDto;
    try {
      // Verificar existencia y propiedad antes de actualizar
      await this.findOne(id, user);

      let doctor: DoctorEntity | undefined = undefined;
      if (doctorId) {
        doctor = await this.doctorService.findOne(doctorId);
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found!',
          });
        }
      }

      // Preparamos el objeto para actualizar, manejando la relación explícitamente
      const patientToUpdate = await this.patientRepository.preload({
        id,
        ...rest,
        ...(doctor ? { doctor } : {}),
      });

      if (!patientToUpdate) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      await this.patientRepository.save(patientToUpdate);
      const updatedPatient = await this.findOne(id, user);

      const fullUser = await this.usersService.findOne(user.id);
      if (fullUser && updatedPatient) {
        await this.auditoriasService.record(
          fullUser,
          fullUser.organization,
          'UPDATE',
          'PACIENTE',
          id,
          `Se actualizó la información del paciente ${updatedPatient.firstName} ${updatedPatient.lastName}`,
        );
      }
      return updatedPatient;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      // Verificar existencia y propiedad antes de eliminar
      const patient = await this.findOne(id, user);

      if (!patient) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      const fullUser = await this.usersService.findOne(user.id);

      const result = await this.patientRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      if (fullUser) {
        await this.auditoriasService.record(
          fullUser,
          fullUser.organization,
          'DELETE',
          'PACIENTE',
          id,
          `Se eliminó (desactivó) al paciente ${patient.firstName} ${patient.lastName}`,
        );
      }

      return { ...patient, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
