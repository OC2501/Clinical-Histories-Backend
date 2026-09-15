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
import { UploadsModule } from './uploads/uploads.module';
import { OrganizationModule } from './organization/organization.module';
import { AuditoriasModule } from './auditorias/auditorias.module';
import { GeneralReportsModule } from './general-reports/general-reports.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { AlertsModule } from './alerts/alerts.module';
import { HealthController } from './health.controller';
import { ConsultasModule } from './consultas/consultas.module';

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
    UploadsModule,
    OrganizationModule,
    AuditoriasModule,
    GeneralReportsModule,
    ThrottlerModule.forRoot([{
      ttl: 60000, // 1 minuto
      limit: 10,  // 10 solicitudes por minuto globalmente
    }]),
    AlertsModule,
    ConsultasModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
