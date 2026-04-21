import { forwardRef, Module } from '@nestjs/common';
import { PatientService } from './patient.service';
import { PatientController } from './patient.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientEntity } from './entities/patient.entity';
import { UsersModule } from 'src/users/users.module';
import { DoctorModule } from 'src/doctor/doctor.module';
import { ClinicalHistoryModule } from 'src/clinical-history/clinical-history.module';
import { AuditoriasModule } from 'src/auditorias/auditorias.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PatientEntity]),
    UsersModule,
    AuditoriasModule,
    forwardRef(() => DoctorModule),
    forwardRef(() => ClinicalHistoryModule),
  ],
  controllers: [PatientController],
  providers: [PatientService],
  exports: [PatientService],
})
export class PatientModule {}
