import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeneralReportsService } from './general-reports.service';
import { GeneralReportsController } from './general-reports.controller';
import { PatientEntity } from '../patient/entities/patient.entity';
import { ClinicalHistoryEntity } from '../clinical-history/entities/clinical-history.entity';
import { ClinicalHistoryNoteEntity } from '../clinical-history-note/entities/clinical-history-note.entity';
import { DoctorEntity } from '../doctor/entities/doctor.entity';
import { AppointmentEntity } from '../appointment/entities/appointment.entity';
import { ConsultaEntity } from '../consultas/entities/consulta.entity';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PatientEntity,
      ClinicalHistoryEntity,
      ClinicalHistoryNoteEntity,
      DoctorEntity,
      AppointmentEntity,
      ConsultaEntity,
    ]),
    AuthModule,
    UsersModule,
  ],
  controllers: [GeneralReportsController],
  providers: [GeneralReportsService],
})
export class GeneralReportsModule {}
