import { forwardRef, Module } from '@nestjs/common';
import { DoctorService } from './doctor.service';
import { DoctorController } from './doctor.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DoctorEntity } from './entities/doctor.entity';
import { UsersModule } from 'src/users/users.module';
import { PatientModule } from 'src/patient/patient.module';
import { ScheduleModule } from 'src/schedule/schedule.module';
import { AppointmentModule } from 'src/appointment/appointment.module';
import { ClinicalHistoryModule } from 'src/clinical-history/clinical-history.module';
import { SpecialtyModule } from 'src/specialty/specialty.module';


@Module({
  imports: [
    TypeOrmModule.forFeature([DoctorEntity]),
    UsersModule,
    forwardRef(() => PatientModule,),
    forwardRef(() => ScheduleModule),
    forwardRef(() => AppointmentModule),
    forwardRef(() => ClinicalHistoryModule),
    forwardRef(() => SpecialtyModule),
  ],
  controllers: [DoctorController],
  providers: [DoctorService],
  exports: [DoctorService],
})
export class DoctorModule {}
