import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorService } from 'src/doctor/doctor.service';
import { DoctorEntity } from 'src/doctor/entities/doctor.entity';
import { SpecialtyTemplateEntity } from './entities/specialty.entity';
import { CreateSpecialtyDto } from './dto/create-specialty.dto';
import { UpdateSpecialtyDto } from './dto/update-specialty.dto';
import { UsersService } from 'src/users/users.service';


@Injectable()
export class SpecialtyService {
  constructor(
      @InjectRepository(SpecialtyTemplateEntity)
      private readonly specialtyTemplateRepository: Repository<SpecialtyTemplateEntity>,
      private readonly usersService: UsersService,
    ) {}
  
  async create(createSpecialtyDto: CreateSpecialtyDto, authUserId: string) {
  // SEGURIDAD: Ignoramos el doctorId del DTO y usamos el del usuario autenticado
  const { doctorId: _, ...rest } = createSpecialtyDto;
  try {
    const user = await this.usersService.findOne(authUserId);
    // Asumimos que el usuario tiene un perfil de doctor asociado (relación doctorProfile)
    // Accedemos al primer perfil si es un array, o a la propiedad si es objeto, según tu estructura.
    // Basado en tu JSON anterior, doctorProfile es un array.
    const doctor = (user as any).doctorProfile?.[0];

    if (!doctor) {
      throw new ManagerError({
        type: 'NOT_FOUND',
        message: 'Doctor profile not found for this user!',
      });
    }

    // Usar .create() prepara el objeto según el tipo de la Entidad
    const newSpecialty = this.specialtyTemplateRepository.create({
      ...rest,
      doctor,
    });

    const specialty = await this.specialtyTemplateRepository.save(newSpecialty);

    if (!specialty) {
      throw new ManagerError({
        type: 'CONFLICT',
        message: 'Specialty not created!',
      });
    }

    return specialty;
  } catch (error) {
    ManagerError.createSignatureError(error.message);
  }
  }
  
    async findAll(paginationDto: PaginationDto, user: any) {
      const { page, limit } = paginationDto;
      const skip = (page - 1) * limit;
      const { id: userId, role } = user;
      
        try {
        const qb = this.specialtyTemplateRepository.createQueryBuilder('specialtyTemplate')
            .where({ isActive: true })
            .leftJoinAndSelect('specialtyTemplate.doctor', 'doctor')
            .leftJoin('doctor.user', 'user') // Unimos con usuario para filtrar
            .take(limit)
            .skip(skip);

        if (role !== 'ADMIN') {
          qb.andWhere('user.id = :userId', { userId });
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
  
    async findOne(id: string, user: any) {
      const { id: userId, role } = user;
      try {
        const qb = this.specialtyTemplateRepository.createQueryBuilder('specialtyTemplate')
          .where({ id, isActive: true })
          .leftJoinAndSelect('specialtyTemplate.doctor', 'doctor')
          .leftJoin('doctor.user', 'user');

        if (role !== 'ADMIN') {
          qb.andWhere('user.id = :userId', { userId });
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
        ManagerError.createSignatureError(error.message);
      }
    }

    async findBySpecialty(specialtyName: string, user: any) {
    const { id: userId, role } = user;
    try {
      const qb = this.specialtyTemplateRepository.createQueryBuilder('specialtyTemplate')
        .where({ specialty: specialtyName, isActive: true })
        .leftJoinAndSelect('specialtyTemplate.doctor', 'doctor')
        .leftJoin('doctor.user', 'user');

      if (role !== 'ADMIN') {
        qb.andWhere('user.id = :userId', { userId });
      }

      const templates = await qb.getMany();

      return templates;
    } catch (error) {
      throw ManagerError.createSignatureError(error.message);
    }
  }
  
    async update(id: string, updateSpecialtyDto: UpdateSpecialtyDto, user: any){
      try {
        // Primero verificamos que la especialidad exista y pertenezca al usuario
        await this.findOne(id, user);

        const specialty = await this.specialtyTemplateRepository.update(
          { id, isActive: true },
          updateSpecialtyDto,
        );
        if (specialty.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Specialty not found',
          });
        }
  
        return specialty;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async remove(id: string, user: any) {
      try {
        // Primero verificamos que la especialidad exista y pertenezca al usuario
        await this.findOne(id, user);

        const specialty = await this.specialtyTemplateRepository.update(
          { id, isActive: true },
          { isActive: false },
        );
        if (specialty.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Specialty not found',
          });
        }
  
        
        return specialty;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
}