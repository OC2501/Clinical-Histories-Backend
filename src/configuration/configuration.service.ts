import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationEntity } from './entities/configuration.entity';
import { CreateConfigurationDto } from './dto/create-configuration.dto';
import { UpdateConfigurationDto } from './dto/update-configuration.dto';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class ConfigurationService {
  constructor(
    @InjectRepository(ConfigurationEntity)
    private readonly ConfigurationRepository: Repository<ConfigurationEntity>,
    private readonly usersService: UsersService,
  ) {}

  async create(
    createConfigurationDto: CreateConfigurationDto,
    authUserId: string,
  ) {
    // Por seguridad, ignoramos cualquier userId que venga en el DTO
    // y usamos el ID del usuario autenticado desde el token.
    const { userId, ...rest } = createConfigurationDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      const configuration = await this.ConfigurationRepository.save({
        ...rest,
        user,
      });

      if (!configuration) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Configuration not created!',
        });
      }

      if (configuration.user) {
        delete (configuration.user as any).password;
      }

      return configuration;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: any) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { id: userId, systemRole, organizationRole } = user;
    const isAdmin =
      systemRole === 'SUPERADMIN' ||
      systemRole === 'ADMIN' ||
      organizationRole === 'ADMIN' ||
      organizationRole === 'OWNER';

    try {
      const qb = this.ConfigurationRepository.createQueryBuilder(
        'configuration',
      )
        .where({ isActive: true })
        .leftJoinAndSelect('configuration.user', 'user')
        .take(limit)
        .skip(skip);

      if (!isAdmin) {
        qb.andWhere('configuration.user.id = :userId', { userId });
      }

      const [data, total] = await qb.getManyAndCount();

      data.forEach((config) => {
        if (config.user) {
          delete (config.user as any).password;
        }
      });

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

  async findOne(id: string, user: any) {
    const { id: userId, systemRole, organizationRole } = user;
    const isAdmin =
      systemRole === 'SUPERADMIN' ||
      systemRole === 'ADMIN' ||
      organizationRole === 'ADMIN' ||
      organizationRole === 'OWNER';
    try {
      const qb = this.ConfigurationRepository.createQueryBuilder(
        'configuration',
      )
        .where({ id, isActive: true, user: { id: userId } })
        .leftJoinAndSelect('configuration.user', 'user');

      if (!isAdmin) {
        qb.andWhere('configuration.user.id = :userId', { userId });
      }

      const configuration = await qb.getOne();

      if (!configuration) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Configuration not found',
        });
      }

      if (configuration.user) {
        delete (configuration.user as any).password;
      }

      return configuration;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateConfigurationDto: UpdateConfigurationDto,
    user: any,
  ) {
    const { id: userId, systemRole, organizationRole } = user;
    const isAdmin =
      systemRole === 'SUPERADMIN' ||
      systemRole === 'ADMIN' ||
      organizationRole === 'ADMIN' ||
      organizationRole === 'OWNER';
    try {
      const whereClause: any = { id, isActive: true };
      if (!isAdmin) {
        whereClause.user = { id: userId };
      }

      const configuration = await this.ConfigurationRepository.update(
        whereClause,
        updateConfigurationDto,
      );
      if (configuration.affected && configuration.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Configuration not found',
        });
      }

      return configuration;
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: any) {
    const { id: userId, systemRole, organizationRole } = user;
    const isAdmin =
      systemRole === 'SUPERADMIN' ||
      systemRole === 'ADMIN' ||
      organizationRole === 'ADMIN' ||
      organizationRole === 'OWNER';
    try {
      const whereClause: any = { id, isActive: true };
      if (!isAdmin) {
        whereClause.user = { id: userId };
      }

      const configuration = await this.ConfigurationRepository.update(
        whereClause,
        { isActive: false },
      );
      if (configuration.affected && configuration.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Configuration not found',
        });
      }

      return configuration;
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }
}
