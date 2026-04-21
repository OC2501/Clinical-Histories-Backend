import { forwardRef, Module } from '@nestjs/common';
import { ClinicalHistoryNoteService } from './clinical-history-note.service';
import { ClinicalHistoryNoteController } from './clinical-history-note.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClinicalHistoryNoteEntity } from './entities/clinical-history-note.entity';
import { ClinicalHistoryModule } from 'src/clinical-history/clinical-history.module';
import { UsersModule } from 'src/users/users.module';

import { AuditoriasModule } from 'src/auditorias/auditorias.module';
import { AppointmentModule } from 'src/appointment/appointment.module';
import { PatientModule } from 'src/patient/patient.module';
import { PatientEntity } from 'src/patient/entities/patient.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ClinicalHistoryNoteEntity, PatientEntity]),
    AuditoriasModule,
    forwardRef(() => ClinicalHistoryModule),
    forwardRef(() => UsersModule),
    forwardRef(() => AppointmentModule),
    forwardRef(() => PatientModule),
  ],
  controllers: [ClinicalHistoryNoteController],
  providers: [ClinicalHistoryNoteService],
  exports: [ClinicalHistoryNoteService],
})
export class ClinicalHistoryNoteModule {}
