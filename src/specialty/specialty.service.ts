import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SpecialtyTemplateEntity } from './entities/specialty.entity';
import { CreateSpecialtyDto } from './dto/create-specialty.dto';
import { UpdateSpecialtyDto } from './dto/update-specialty.dto';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

@Injectable()
export class SpecialtyService {
  constructor(
    @InjectRepository(SpecialtyTemplateEntity)
    private readonly specialtyTemplateRepository: Repository<SpecialtyTemplateEntity>,
    private readonly usersService: UsersService,
  ) {}

  async create(createSpecialtyDto: CreateSpecialtyDto, authUserId: string) {
    const { doctorId: _, ...rest } = createSpecialtyDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }
      const doctor = user.doctorProfile ?? null;

      const newSpecialty = this.specialtyTemplateRepository.create({
        ...rest,
        ...(doctor ? { doctor } : {}),
      });

      const specialty =
        await this.specialtyTemplateRepository.save(newSpecialty);

      if (!specialty) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Specialty not created!',
        });
      }

      return specialty;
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
      const qb = this.specialtyTemplateRepository
        .createQueryBuilder('specialtyTemplate')
        .where({ isActive: true })
        .leftJoinAndSelect('specialtyTemplate.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_ref')
        .take(limit)
        .skip(skip);

      // 1. Filtrado por organización
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere(
          '(specialtyTemplate.organization_id = :orgId OR doctor.organization_id = :orgId)',
          { orgId: user['organization']?.id },
        );
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        qb.andWhere(
          '(specialtyTemplate.doctorId IS NULL OR user_ref.id = :userId)',
          { userId },
        );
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
      const qb = this.specialtyTemplateRepository
        .createQueryBuilder('specialtyTemplate')
        .where({ id, isActive: true })
        .leftJoinAndSelect('specialtyTemplate.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_ref');

      // 1. Filtrado por organización
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere(
          '(specialtyTemplate.organization_id = :orgId OR doctor.organization_id = :orgId)',
          { orgId: user['organization']?.id },
        );
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        qb.andWhere(
          '(specialtyTemplate.doctorId IS NULL OR user_ref.id = :userId)',
          { userId },
        );
      }

      const specialty = await qb.getOne();

      if (!specialty) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Specialty not found',
        });
      }

      return specialty;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findBySpecialty(specialtyName: string, user: UserPayload) {
    const { systemRole, organizationRole } = user;
    try {
      const qb = this.specialtyTemplateRepository
        .createQueryBuilder('specialtyTemplate')
        .where({ specialty: specialtyName, isActive: true })
        .leftJoinAndSelect('specialtyTemplate.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_ref');

      // 1. Filtrado por organización
      if (systemRole !== 'SUPERADMIN') {
        qb.andWhere(
          '(specialtyTemplate.organization_id = :orgId OR doctor.organization_id = :orgId)',
          { orgId: user['organization']?.id },
        );
      }

      // 2. No aplicamos restricción de userId aquí porque queremos que los doctores de la misma clínica compartan plantillas?
      // Por ahora, solo restringimos a nivel de organización.

      const templates = await qb.getMany();
      return templates;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateSpecialtyDto: UpdateSpecialtyDto,
    user: UserPayload,
  ) {
    try {
      await this.findOne(id, user);

      const result = await this.specialtyTemplateRepository.update(
        { id, isActive: true },
        updateSpecialtyDto,
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Specialty not found',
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
      await this.findOne(id, user);

      const result = await this.specialtyTemplateRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Specialty not found',
        });
      }

      return { success: true };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
