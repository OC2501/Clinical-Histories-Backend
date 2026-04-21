import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultingRoomEntity } from './entities/consulting-room.entity';
import { CreateConsultingRoomDto } from './dto/create-consulting-room.dto';
import { UpdateConsultingRoomDto } from './dto/update-consulting-room.dto';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';

import {
  OrganizationPlanType,
  OrganizationRole,
  SystemRole,
} from 'src/common/enums/roles';

@Injectable()
export class ConsultingRoomService {
  constructor(
    @InjectRepository(ConsultingRoomEntity)
    private readonly consultingRoomRepository: Repository<ConsultingRoomEntity>,
    private readonly usersService: UsersService,
  ) {}

  async create(
    createConsultingRoomDto: CreateConsultingRoomDto,
    authUserId: string,
  ) {
    const { userId: _, ...rest } = createConsultingRoomDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      // SOLO OWNER o ADMIN pueden crear consultorios, O un médico con plan INDEPENDIENTE
      const isIndependentDoctor =
        user.organizationRole === OrganizationRole.DOCTOR &&
        user.organization?.planType === OrganizationPlanType.INDEPENDENT;
      const canManage =
        user.systemRole === SystemRole.SUPERADMIN ||
        user.organizationRole === OrganizationRole.ADMIN ||
        user.organizationRole === OrganizationRole.OWNER ||
        isIndependentDoctor;

      if (!canManage) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Only clinic owners or admins can create consulting rooms.',
        });
      }

      const consultingRoom = await this.consultingRoomRepository.save({
        ...rest,
        user,
        organization: user.organization,
      });

      if (!consultingRoom) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Consulting room not created!',
        });
      }

      return consultingRoom;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { systemRole } = user;

    try {
      const qb = this.consultingRoomRepository
        .createQueryBuilder('consultingRoom')
        .where({ isActive: true })
        .leftJoinAndSelect('consultingRoom.schedules', 'schedules')
        .take(limit)
        .skip(skip);

      // 1. Filtrado por organización
      if (systemRole !== 'SUPERADMIN') {
        qb.andWhere('consultingRoom.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // ELIMINADO: Restricción por userId para permitir que médicos vean todos los consultorios de la clínica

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
    const { systemRole } = user;
    try {
      const qb = this.consultingRoomRepository
        .createQueryBuilder('consultingRoom')
        .where({ id, isActive: true })
        .leftJoinAndSelect('consultingRoom.schedules', 'schedules');

      // 1. Filtrado por organización
      if (systemRole !== 'SUPERADMIN') {
        qb.andWhere('consultingRoom.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      const consultingRoom = await qb.getOne();

      if (!consultingRoom) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting room not found',
        });
      }

      return consultingRoom;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateConsultingRoomDto: UpdateConsultingRoomDto,
    user: UserPayload,
  ) {
    try {
      // SOLO OWNER o ADMIN pueden editar, O un médico con plan INDEPENDIENTE
      const isIndependentDoctor =
        user.organizationRole === OrganizationRole.DOCTOR &&
        user['organization']?.planType === OrganizationPlanType.INDEPENDENT;
      const canManage =
        user.systemRole === SystemRole.SUPERADMIN ||
        user.organizationRole === OrganizationRole.ADMIN ||
        user.organizationRole === OrganizationRole.OWNER ||
        isIndependentDoctor;

      if (!canManage) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Only clinic owners or admins can update consulting rooms.',
        });
      }

      await this.findOne(id, user);

      const result = await this.consultingRoomRepository.update(
        { id, isActive: true },
        updateConsultingRoomDto,
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting room not found',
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
      // SOLO OWNER o ADMIN pueden eliminar, O un médico con plan INDEPENDIENTE
      const isIndependentDoctor =
        user.organizationRole === OrganizationRole.DOCTOR &&
        user['organization']?.planType === OrganizationPlanType.INDEPENDENT;
      const canManage =
        user.systemRole === SystemRole.SUPERADMIN ||
        user.organizationRole === OrganizationRole.ADMIN ||
        user.organizationRole === OrganizationRole.OWNER ||
        isIndependentDoctor;

      if (!canManage) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Only clinic owners or admins can delete consulting rooms.',
        });
      }

      const consultingRoom = await this.findOne(id, user);

      const result = await this.consultingRoomRepository.update(
        { id, isActive: true },
        {
          isActive: false,
        },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting room not found',
        });
      }

      return { ...consultingRoom, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
