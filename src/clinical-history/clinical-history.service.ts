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


@Injectable()
export class ClinicalHistoryService {
  constructor(
      @InjectRepository(ClinicalHistoryEntity)
      private readonly clinicalHistoryRepository: Repository<ClinicalHistoryEntity>,
      private readonly doctorService: DoctorService,
      private readonly patientService: PatientService,
      private readonly usersService: UsersService,
    ) {}
  
    async create(createClinicalHistoryDto: CreateClinicalHistoryDto, authUserId: string) {
      const { formData, doctorId, patientId, ...rest } = createClinicalHistoryDto;
      try {
        const user = await this.usersService.findOne(authUserId);
        if (!user) throw new ManagerError({ type: 'NOT_FOUND', message: 'User not found!' });

        const doctorProfile = (user as any).doctorProfile?.[0];
        let finalDoctorId = doctorId;
        if (doctorProfile) {
          finalDoctorId = doctorProfile.id;
        }

        let doctor: DoctorEntity | undefined = undefined;
        if (finalDoctorId) {
          doctor = await this.doctorService.findOne(finalDoctorId);
          if (!doctor) {
            throw new ManagerError({
              type: 'NOT_FOUND',
              message: 'Doctor not found!',
            });
          }
        }
        let patient: PatientEntity | undefined = undefined;
        if (patientId) {
          patient = await this.patientService.findOne(patientId, user);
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
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async findAll(paginationDto: PaginationDto, user: any) {
      const { page, limit } = paginationDto;
      const skip = (page - 1) * limit;
      const { id: userId, role } = user;
      
        try {
        const qb = this.clinicalHistoryRepository.createQueryBuilder('clinicalHistory')
            .where({ isActive: true })
            .leftJoinAndSelect('clinicalHistory.doctor', 'doctor')
            .leftJoin('doctor.user', 'user')
            .leftJoinAndSelect('clinicalHistory.patient', 'patient')
            .leftJoinAndSelect('clinicalHistory.notes', 'notes')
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
        const qb = this.clinicalHistoryRepository.createQueryBuilder('clinicalHistory')
          .where({ id, isActive: true })
          .leftJoinAndSelect('clinicalHistory.doctor', 'doctor')
          .leftJoin('doctor.user', 'user')
          .leftJoinAndSelect('clinicalHistory.patient', 'patient')
          .leftJoinAndSelect('clinicalHistory.notes', 'notes');

        if (role !== 'ADMIN') {
          qb.andWhere('user.id = :userId', { userId });
        }

        const schedule = await qb.getOne();
        
        if (!schedule) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history not found',
          });
        }
      
         return schedule;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async update(id: string, updateClinicalHistoryDto: UpdateClinicalHistoryDto, user: any){
      try {
        // Verificar propiedad
        await this.findOne(id, user);

        const clinicalHistory = await this.clinicalHistoryRepository.update(
          { id, isActive: true },
          updateClinicalHistoryDto,
        );
        if (clinicalHistory.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history not found',
          });
        }
  
        return clinicalHistory;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async remove(id: string, user: any) {
      try {
        // Verificar propiedad
        await this.findOne(id, user);

        const clinicalHistory = await this.clinicalHistoryRepository.update(
          { id, isActive: true },
          { isActive: false },
        );
        if (clinicalHistory.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history not found',
          });
        }
  
        
        return clinicalHistory;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
}