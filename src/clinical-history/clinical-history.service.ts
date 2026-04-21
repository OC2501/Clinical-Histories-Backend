import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorService } from 'src/doctor/doctor.service';
import { DoctorEntity } from 'src/doctor/entities/doctor.entity';
import { ClinicalHistoryEntity } from './entities/clinical-history.entity';
import { CreateClinicalHistoryDto } from './dto/create-clinical-history.dto';
import { UpdateClinicalHistoryDto } from './dto/update-clinical-history.dto';
import { PatientService } from 'src/patient/patient.service';
import { PatientEntity } from 'src/patient/entities/patient.entity';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

@Injectable()
export class ClinicalHistoryService {
  constructor(
    @InjectRepository(ClinicalHistoryEntity)
    private readonly clinicalHistoryRepository: Repository<ClinicalHistoryEntity>,
    private readonly doctorService: DoctorService,
    private readonly patientService: PatientService,
    private readonly usersService: UsersService,
  ) {}

  async create(
    createClinicalHistoryDto: CreateClinicalHistoryDto,
    authUserId: string,
  ) {
    const { formData, doctorId, patientId, ...rest } = createClinicalHistoryDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user)
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });

      const doctorProfile = user.doctorProfile;
      let finalDoctorId = doctorId;
      if (doctorProfile) {
        finalDoctorId = doctorProfile.id;
      }

      let doctor: DoctorEntity | undefined = undefined;
      if (finalDoctorId) {
        doctor = await this.doctorService.findOne(
          finalDoctorId,
          user as unknown as UserPayload,
        );
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found!',
          });
        }
      }
      let patient: PatientEntity | undefined = undefined;
      if (patientId) {
        patient = await this.patientService.findOne(
          patientId,
          user as unknown as UserPayload,
        );
        if (!patient) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Patient not found!',
          });
        }
      }

      const clinicalHistory = await this.clinicalHistoryRepository.save({
        ...rest,
        ...formData,
        doctor,
        patient,
      });

      if (!clinicalHistory) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Clinical history not created!',
        });
      }

      return clinicalHistory;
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
      const qb = this.clinicalHistoryRepository
        .createQueryBuilder('clinicalHistory')
        .where({ isActive: true })
        .leftJoinAndSelect('clinicalHistory.doctor', 'doctor')
        .leftJoinAndSelect('doctor.user', 'user_alias')
        .leftJoinAndSelect('clinicalHistory.patient', 'patient')
        .leftJoinAndSelect('clinicalHistory.notes', 'notes')
        .take(limit)
        .skip(skip);

      // 1. Filtrado por organización (vía paciente)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        qb.andWhere('user_alias.id = :userId', { userId });
      }

      const [data, total] = await qb.getManyAndCount();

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
      const qb = this.clinicalHistoryRepository
        .createQueryBuilder('clinicalHistory')
        .where(
          'clinicalHistory.id = :id AND clinicalHistory.isActive = :isActive',
          { id, isActive: true },
        )
        .leftJoinAndSelect('clinicalHistory.doctor', 'doctor')
        .leftJoinAndSelect('doctor.user', 'user_alias')
        .leftJoinAndSelect('clinicalHistory.patient', 'patient')
        .leftJoinAndSelect('clinicalHistory.notes', 'notes');

      // 1. Filtrado por organización (vía paciente)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        qb.andWhere('user_alias.id = :userId', { userId });
      }

      const clinicalHistory = await qb.getOne();

      if (!clinicalHistory) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history not found',
        });
      }

      return clinicalHistory;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateClinicalHistoryDto: UpdateClinicalHistoryDto,
    user: UserPayload,
  ) {
    try {
      // Verificar propiedad (findOne ya aplica los filtros por rol e organización)
      await this.findOne(id, user);

      const result = await this.clinicalHistoryRepository.update(
        { id, isActive: true },
        updateClinicalHistoryDto,
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history not found',
        });
      }

      return await this.findOne(id, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      // Verificar propiedad
      const clinicalHistory = await this.findOne(id, user);

      const result = await this.clinicalHistoryRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Clinical history not found',
        });
      }

      return { ...clinicalHistory, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
