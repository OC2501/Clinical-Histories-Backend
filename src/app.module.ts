import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSourceConfig } from 'src/common/config/data.source';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { DoctorModule } from './doctor/doctor.module';
import { PatientModule } from './patient/patient.module';
import { AppointmentModule } from './appointment/appointment.module';
import { ConfigurationModule } from './configuration/configuration.module';
import { ConsultingRoomModule } from './consulting-room/consulting-room.module';
import { ScheduleModule } from './schedule/schedule.module';
import { ConfigModule } from '@nestjs/config';
import { ClinicalHistoryModule } from './clinical-history/clinical-history.module';
import { SpecialtyModule } from './specialty/specialty.module';
import { ClinicalHistoryNoteModule } from './clinical-history-note/clinical-history-note.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: `.env.${(process.env.NODE_ENV ?? 'development').trim()}`,
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(DataSourceConfig),
    UsersModule,
    AuthModule,
    DoctorModule,
    PatientModule,
    AppointmentModule,
    ConfigurationModule,
    ConsultingRoomModule,
    ScheduleModule,
    ClinicalHistoryModule,
    SpecialtyModule,
    ClinicalHistoryNoteModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
