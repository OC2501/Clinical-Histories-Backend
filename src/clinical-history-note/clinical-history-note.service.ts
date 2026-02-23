import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClinicalHistoryNoteEntity } from './entities/clinical-history-note.entity';
import { ClinicalHistoryService } from 'src/clinical-history/clinical-history.service';
import { CreateClinicalHistoryNoteDto } from './dto/create-clinical-history-note.dto';
import { UpdateClinicalHistoryNoteDto } from './dto/update-clinical-history-note.dto';


@Injectable()
export class ClinicalHistoryNoteService {
  constructor(
      @InjectRepository(ClinicalHistoryNoteEntity)
      private readonly clinicalHistoryNoteRepository: Repository<ClinicalHistoryNoteEntity>,
      private readonly clinicalHistoryService: ClinicalHistoryService
    ) {}
  
    async create(createClinicalHistoryNoteDto: CreateClinicalHistoryNoteDto, user: any) {
      const { clinicalHistoryId, ...rest } = createClinicalHistoryNoteDto;
      try {
        const clinicalHistory = await this.clinicalHistoryService.findOne(clinicalHistoryId, user);
        if (!clinicalHistory) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history not found!',
          });
        }
        

        const clinicalHistoryNote = await this.clinicalHistoryNoteRepository.save({
          ...rest,
          clinicalHistory,
        });
  
        if (!clinicalHistoryNote) {
          throw new ManagerError({
            type: 'CONFLICT',
            message: 'Clinical history not created!',
          });
        }
  
        return clinicalHistoryNote;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async findAll(paginationDto: PaginationDto, user: any) {
      const { page, limit } = paginationDto;
      const skip = (page - 1) * limit;
      const { id: userId, role } = user;
      
        try {
        const qb = this.clinicalHistoryNoteRepository.createQueryBuilder('clinicalHistoryNote')
            .where({ isActive: true })
            .leftJoinAndSelect('clinicalHistoryNote.clinicalHistory', 'clinicalHistory')
            .leftJoin('clinicalHistory.doctor', 'doctor')
            .leftJoin('doctor.user', 'user')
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
        const qb = this.clinicalHistoryNoteRepository.createQueryBuilder('clinicalHistoryNote')
          .where({ id, isActive: true })
          .leftJoinAndSelect('clinicalHistoryNote.clinicalHistory', 'clinicalHistory')
          .leftJoin('clinicalHistory.doctor', 'doctor')
          .leftJoin('doctor.user', 'user');

        if (role !== 'ADMIN') {
          qb.andWhere('user.id = :userId', { userId });
        }

        const clinicalHistoryNote = await qb.getOne();
        
        if (!clinicalHistoryNote) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history note not found',
          });
        }
      
         return clinicalHistoryNote;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async update(id: string, updateClinicalHistoryNoteDto: UpdateClinicalHistoryNoteDto, user: any){
      try {
        // Verificar propiedad
        await this.findOne(id, user);

        const clinicalHistoryNote = await this.clinicalHistoryNoteRepository.update(
          { id, isActive: true },
          updateClinicalHistoryNoteDto,
        );
        if (clinicalHistoryNote.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history note not found',
          });
        }
  
        return clinicalHistoryNote;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
  
    async remove(id: string, user: any) {
      try {
        // Verificar propiedad
        await this.findOne(id, user);

        const clinicalHistoryNote = await this.clinicalHistoryNoteRepository.update(
          { id, isActive: true },
          { isActive: false },
        );
        if (clinicalHistoryNote.affected === 0) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Clinical history note not found',
          });
        }
  
        
        return clinicalHistoryNote;
      } catch (error) {
        ManagerError.createSignatureError(error.message);
      }
    }
}
