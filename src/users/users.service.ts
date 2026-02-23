import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
      @InjectRepository(UserEntity)
      private readonly UserRepository: Repository<UserEntity>,
    ) {}
  
    async create(createUserDto: CreateUserDto,) {
      try {
        createUserDto.password = await bcrypt.hash(createUserDto.password, 10);
        const user = await this.UserRepository.save(createUserDto);
  
        if (!user) {
          throw new ManagerError({
            type: 'CONFLICT',
            message: 'User not created!',
          });
        }
  
        return user;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async findAll(paginationDto: PaginationDto, user: any) {
      const { page, limit } = paginationDto;
      const skip = (page - 1) * limit;
      const { role } = user;

      if (role !== 'ADMIN') {
        throw new ManagerError({ type: 'UNAUTHORIZED', message: 'Only admins can list users' });
      }
      
        try {
        const [total, data] = await Promise.all([
          this.UserRepository.count({ where: { isActive: true } }),
          this.UserRepository
            .createQueryBuilder('user')
            .where('user.isActive = :isActive', { isActive: true })
            .leftJoinAndSelect('user.doctorProfile', 'doctor')
            .leftJoinAndSelect('user.patients', 'patients_alias')
            .take(limit)
            .skip(skip)
            .getMany(),
        ]);
  
        const lastPage = Math.ceil(total / limit);
  
        return {
          data,
          total,
          page,
          limit,
          lastPage,
        };
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    
  
    async findOne(id: string, user?: any) {
      try {
        if (user && user.role !== 'ADMIN' && user.id !== id) {
          throw new ManagerError({ type: 'UNAUTHORIZED', message: 'Unauthorized' });
        }

        const userEntity = await this.UserRepository
          .createQueryBuilder('user')
          .where('user.id = :id AND user.isActive = :isActive', { id, isActive: true })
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
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async update(id: string, updateUserDto: UpdateUserDto, user: any){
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
  
        return updateResult;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async remove(id: string, user: any) {
      try {
        // Verificar permisos y existencia
        await this.findOne(id, user);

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
  
        
        return updateResult;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }

    async findOneByEmail(email: string) {
    try {
      const user = await this.UserRepository.findOne({
        where: { email, isActive: true },
      });
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found',
        });
      }
      return user;
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }
}