import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity';
import * as bcrypt from 'bcrypt';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

import { AuditoriasService } from 'src/auditorias/auditorias.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly UserRepository: Repository<UserEntity>,
    private readonly auditoriasService: AuditoriasService,
  ) {}

  async create(createUserDto: CreateUserDto, authUser: UserPayload) {
    if (authUser.systemRole !== SystemRole.SUPERADMIN) {
      if (createUserDto.systemRole && createUserDto.systemRole !== SystemRole.USER) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Only SUPERADMIN can assign system roles',
        });
      }
      if (
        createUserDto.organizationRole &&
        createUserDto.organizationRole !== OrganizationRole.DOCTOR &&
        createUserDto.organizationRole !== OrganizationRole.NURSE &&
        createUserDto.organizationRole !== OrganizationRole.SECRETARY
      ) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Admins can only create Doctors, Nurses or Secretaries',
        });
      }
    }

    try {
      createUserDto.password = await bcrypt.hash(createUserDto.password, 10);
      const user = await this.UserRepository.save({
        ...createUserDto,
        organization: { id: authUser['organization']?.id },
      });

      if (!user) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'User not created!',
        });
      }

      const creator = await this.findOne(authUser.id);
      if (creator && creator.organization && user && !Array.isArray(user)) {
        await this.auditoriasService.record(
          creator,
          creator.organization,
          'CREATE',
          'USUARIO',
          user.id,
          `Se creó el usuario ${user.name} (${user.email}) con rol ${user.organizationRole}`,
        );
      }

      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { systemRole, organizationRole } = user;

    if (
      systemRole !== SystemRole.SUPERADMIN &&
      organizationRole !== OrganizationRole.ADMIN &&
      organizationRole !== OrganizationRole.OWNER
    ) {
      throw new ManagerError({
        type: 'UNAUTHORIZED',
        message: 'Only admins can list users',
      });
    }

    try {
      const qb = this.UserRepository.createQueryBuilder('user')
        .where('user.isActive = :isActive', { isActive: true })
        .leftJoinAndSelect('user.doctorProfile', 'doctor');

      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('user.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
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

  async findOne(id: string, user?: UserPayload) {
    try {
      const isOrgAdmin =
        user?.systemRole === SystemRole.SUPERADMIN ||
        user?.organizationRole === OrganizationRole.ADMIN ||
        user?.organizationRole === OrganizationRole.OWNER;

      if (user && !isOrgAdmin && user.id !== id) {
        throw new ManagerError({
          type: 'UNAUTHORIZED',
          message: 'Unauthorized',
        });
      }

      const qb = this.UserRepository.createQueryBuilder('user')
        .where('user.id = :id AND user.isActive = :isActive', {
          id,
          isActive: true,
        })
        .leftJoinAndSelect('user.doctorProfile', 'doctor')
        .leftJoinAndSelect('user.organization', 'organization');

      if (user && user.systemRole !== 'SUPERADMIN') {
        qb.andWhere('user.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      const userEntity = await qb.getOne();

      if (!userEntity) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      return userEntity;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(id: string, updateUserDto: UpdateUserDto, user: UserPayload) {
    if (user.systemRole !== SystemRole.SUPERADMIN) {
      if (updateUserDto.systemRole && updateUserDto.systemRole !== SystemRole.USER) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Only SUPERADMIN can assign system roles',
        });
      }
      if (
        updateUserDto.organizationRole &&
        updateUserDto.organizationRole !== OrganizationRole.DOCTOR &&
        updateUserDto.organizationRole !== OrganizationRole.NURSE &&
        updateUserDto.organizationRole !== OrganizationRole.SECRETARY
      ) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'Admins can only update users to Doctor, Nurse or Secretary roles',
        });
      }

      const targetUser = await this.findOne(id, user);
      if (
        targetUser.systemRole === SystemRole.SUPERADMIN ||
        targetUser.organizationRole === OrganizationRole.OWNER ||
        (targetUser.organizationRole === OrganizationRole.ADMIN && targetUser.id !== user.id)
      ) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'You do not have permission to edit this user',
        });
      }
    }

    try {
      const existingUser = await this.findOne(id, user);

      if (updateUserDto.password) {
        updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
      }

      if (updateUserDto.securityAnswer1) {
        updateUserDto.securityAnswer1 = await bcrypt.hash(updateUserDto.securityAnswer1.toLowerCase().trim(), 10);
      }

      if (updateUserDto.securityAnswer2) {
        updateUserDto.securityAnswer2 = await bcrypt.hash(updateUserDto.securityAnswer2.toLowerCase().trim(), 10);
      }

      const updateResult = await this.UserRepository.update(
        { id, isActive: true },
        updateUserDto,
      );

      if (updateResult.affected && updateResult.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      const updatedUser = await this.findOne(id, user);
      if (!updatedUser) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found after update',
        });
      }

      const actor = await this.findOne(user.id);

      if (actor && actor.organization) {
        let desc = `Se actualizó el perfil del usuario ${updatedUser.name}`;
        if (updateUserDto.password)
          desc += ' (incluyendo cambio de contraseña)';

        await this.auditoriasService.record(
          actor,
          actor.organization,
          'UPDATE',
          'USUARIO',
          id,
          desc,
        );
      }

      return updatedUser;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      const userToDelete = await this.findOne(id, user);

      if (!userToDelete) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      const updateResult = await this.UserRepository.update(
        { id, isActive: true },
        { isActive: false },
      );

      if (updateResult.affected && updateResult.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      const actor = await this.findOne(user.id);
      if (actor && actor.organization) {
        await this.auditoriasService.record(
          actor,
          actor.organization,
          'DELETE',
          'USUARIO',
          id,
          `Se desactivó el acceso del usuario ${userToDelete.name}`,
        );
      }

      return { ...userToDelete, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findOneByEmail(email: string) {
    try {
      const user = await this.UserRepository.findOne({
        where: { email, isActive: true },
        relations: ['doctorProfile'],
      });
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
      }
      return user;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findNurses(user: UserPayload) {
    try {
      const qb = this.UserRepository.createQueryBuilder('user')
        .where('user.isActive = :isActive', { isActive: true })
        .andWhere('user.organizationRole = :role', { role: OrganizationRole.NURSE });

      if (user.systemRole !== SystemRole.SUPERADMIN && user['organization']?.id) {
        qb.andWhere('user.organization_id = :orgId', {
          orgId: user['organization'].id,
        });
      }

      return await qb.orderBy('user.name', 'ASC').getMany();
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
