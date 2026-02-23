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


@Injectable()
export class PatientService {
  constructor(
      @InjectRepository(PatientEntity)
      private readonly patientRepository: Repository<PatientEntity>,
      private readonly doctorService: DoctorService,
      private readonly usersService: UsersService,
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
        const doctorProfile = (user as any).doctorProfile?.[0];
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
          ...(doctor ? { doctor } : {}),
        } as any);

        const patient = await this.patientRepository.save(entity);

        if (!patient) {
          throw new ManagerError({
            type: 'CONFLICT',
            message: 'Patient not created!',
          });
        }

        return patient;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async findAll(paginationDto: PaginationDto, user: any) {
      const { page, limit } = paginationDto;
      const skip = (page - 1) * limit;
      const { id: userId, role } = user;
      
        try {
        const qb = this.patientRepository.createQueryBuilder('patient');

        qb.where({ isActive: true })
            .leftJoinAndSelect('patient.createdBy', 'createdBy')
            .leftJoinAndSelect('patient.doctor', 'doctor')
            .leftJoinAndSelect('patient.clinicalHistories', 'clinicalHistories')
            .leftJoinAndSelect('patient.appointments', 'appointments');

        // Si NO es admin, filtramos por creador. Si es admin, ve todo.
        if (role !== 'ADMIN') {
          qb.andWhere('patient.createdBy.id = :userId', { userId });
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
        ManagerError.createSignatureError(error.message);
      }
    }
  
    
  
    async findOne(id: string, user: any) {
      const { id: userId, role } = user;
      try {
        const qb = this.patientRepository
          .createQueryBuilder('patient')
          .where({ id, isActive: true });

        if (role !== 'ADMIN') {
          qb.andWhere('patient.createdBy.id = :userId', { userId });
        }

        const patient = await qb
          .leftJoinAndSelect('patient.createdBy', 'createdBy')
          .leftJoinAndSelect('patient.doctor', 'doctor')
          .leftJoinAndSelect('patient.clinicalHistories', 'clinicalHistories')
          .leftJoinAndSelect('patient.appointments', 'appointments')
          .getOne();

        if (!patient) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Patient not found',
          });
        }

        return patient;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async update(id: string, updatePatientDto: UpdatePatientDto, user: any){
      const { id: userId, role } = user;
      try {
        // Verificar existencia y propiedad antes de actualizar
        await this.findOne(id, user);

        const whereClause: any = { id, isActive: true };
        if (role !== 'ADMIN') {
          whereClause.createdBy = { id: userId };
        }

        const patient = await this.patientRepository.update(
          whereClause,
          updatePatientDto,
        );
        if (patient.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Patient not found',
          });
        }
  
        return patient;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async remove(id: string, user: any) {
      const { id: userId, role } = user;
      try {
        // Verificar existencia y propiedad antes de eliminar
        await this.findOne(id, user);

        const whereClause: any = { id, isActive: true };
        if (role !== 'ADMIN') {
          whereClause.createdBy = { id: userId };
        }

        const patient = await this.patientRepository.update(
          whereClause,
          { isActive: false },
        );
        if (patient.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Patient not found',
          });
        }
  
        
        return patient;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
}