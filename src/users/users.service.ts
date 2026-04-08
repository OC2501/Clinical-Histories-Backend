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

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly UserRepository: Repository<UserEntity>,
  ) { }

  async create(createUserDto: CreateUserDto) {
    try {
      createUserDto.password = await bcrypt.hash(createUserDto.password, 10);
      const user = await this.UserRepository.save(createUserDto);

      if (!user) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'User not created!',
        });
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
    const { role } = user;

    if (role !== 'ADMIN') {
      throw new ManagerError({
        type: 'UNAUTHORIZED',
        message: 'Only admins can list users',
      });
    }

    try {
      const [data, total] = await this.UserRepository.createQueryBuilder('user')
        .where('user.isActive = :isActive', { isActive: true })
        .leftJoinAndSelect('user.doctorProfile', 'doctor')
        .leftJoinAndSelect('user.patients', 'patients_alias')
        .take(limit)
        .skip(skip)
        .getManyAndCount();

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
      if (user && user.role !== 'ADMIN' && user.id !== id) {
        throw new ManagerError({
          type: 'UNAUTHORIZED',
          message: 'Unauthorized',
        });
      }

      const userEntity = await this.UserRepository.createQueryBuilder('user')
        .where('user.id = :id AND user.isActive = :isActive', {
          id,
          isActive: true,
        })
        .leftJoinAndSelect('user.doctorProfile', 'doctor')
        .leftJoinAndSelect('user.patients', 'patients_alias')
        .getOne();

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
    try {
      // Verificar permisos y existencia
      await this.findOne(id, user);

      if (updateUserDto.password) {
        updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
      }

      const updateResult = await this.UserRepository.update(
        { id, isActive: true },
        updateUserDto,
      );
      if (updateResult.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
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
      // Verificar permisos y existencia
      const userToDelete = await this.findOne(id, user);

      const updateResult = await this.UserRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (updateResult.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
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
}
