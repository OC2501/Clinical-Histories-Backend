import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorEntity } from './entities/doctor.entity';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { UsersService } from 'src/users/users.service';


@Injectable()
export class DoctorService {
  constructor(
      @InjectRepository(DoctorEntity)
      private readonly DoctorRepository: Repository<DoctorEntity>,
      private readonly usersService: UsersService,
    ) {}
  
    async create(createDoctorDto: CreateDoctorDto, authUserId: string) {
      // Ignoramos el userId del DTO y usamos el del token
      const { userId: _, ...rest } = createDoctorDto;
      try {

      const user = await this.usersService.findOne(authUserId);
        if(!user){
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
       }

        const doctor = await this.DoctorRepository.save({
          ...rest,
          user: { id: authUserId },
        });
  
        if (!doctor) {
          throw new ManagerError({
            type: 'CONFLICT',
            message: 'Doctor not created!',
          });
        }
  
        return doctor;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async findAll(paginationDto: PaginationDto, user: any) {
      const { page, limit } = paginationDto;
      const skip = (page - 1) * limit;
      const { id: userId, role } = user;
      
        try {
        const qb = this.DoctorRepository.createQueryBuilder('doctor')
            .where('doctor.isActive = :isActive', { isActive: true })
            .leftJoinAndSelect('doctor.user', 'user')
            .leftJoinAndSelect('doctor.patients', 'patients')
            .leftJoinAndSelect('doctor.appointments', 'appointments')
            .leftJoinAndSelect('doctor.schedules', 'schedules')
            .leftJoinAndSelect('doctor.clinicalHistories', 'clinicalHistories')
            .leftJoinAndSelect('doctor.specialtyTemplates', 'specialtyTemplates')
            .take(limit)
            .skip(skip);

        if (role !== 'ADMIN') {
          qb.andWhere('doctor.user.id = :userId', { userId });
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
        ManagerError.createSignatureError(error.message);
      }
    }
  
    
  
    async findOne(id: string, user?: any) {
      try {
        const qb = this.DoctorRepository.createQueryBuilder('doctor')
          .where({ id, isActive: true })
          .leftJoinAndSelect('doctor.user', 'user')
          .leftJoinAndSelect('doctor.patients', 'patients')
          .leftJoinAndSelect('doctor.appointments', 'appointments')
          .leftJoinAndSelect('doctor.schedules', 'schedules')
          .leftJoinAndSelect('doctor.clinicalHistories', 'clinicalHistories')
          .leftJoinAndSelect('doctor.specialtyTemplates', 'specialtyTemplates');

        if (user && user.role !== 'ADMIN') {
          qb.andWhere('doctor.user.id = :userId', { userId: user.id });
        }

        const doctor = await qb.getOne();
        
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found',
          });
        }
      
         return doctor;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async update(id: string, updateDoctorDto: UpdateDoctorDto, user: any){
      try {
        // Verificar propiedad
        await this.findOne(id, user);

        const doctor = await this.DoctorRepository.update(
          { id, isActive: true },
          updateDoctorDto,
        );
        if (doctor.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found',
          });
        }
  
        return doctor;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async remove(id: string, user: any) {
      try {
        // Verificar propiedad
        await this.findOne(id, user);

        const doctor = await this.DoctorRepository.update(
          { id, isActive: true },
          { isActive: false },
        );
        if (doctor.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found',
          });
        }
  
        
        return doctor;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
}