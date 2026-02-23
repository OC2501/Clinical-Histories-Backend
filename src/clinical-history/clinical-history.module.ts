import { forwardRef, Module } from '@nestjs/common';
import { ClinicalHistoryService } from './clinical-history.service';
import { ClinicalHistoryController } from './clinical-history.controller';
import { ClinicalHistoryEntity } from './entities/clinical-history.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DoctorModule } from 'src/doctor/doctor.module';
import { ClinicalHistoryNoteModule } from 'src/clinical-history-note/clinical-history-note.module';
import { SpecialtyModule } from 'src/specialty/specialty.module';
import { PatientModule } from 'src/patient/patient.module';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ClinicalHistoryEntity]),
    forwardRef(() => DoctorModule),
    forwardRef(() => ClinicalHistoryNoteModule),
    forwardRef(() => SpecialtyModule),
    forwardRef(() => PatientModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [ClinicalHistoryController],
  providers: [ClinicalHistoryService],
  exports: [ClinicalHistoryService],
})
export class ClinicalHistoryModule {}
