import { Module } from '@nestjs/common';
import { AppointmentService } from './appointment.service';
import { AppointmentController } from './appointment.controller';
import { AppointmentEntity } from './entities/appointment.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from 'src/users/users.module';
import { ConsultingRoomModule } from 'src/consulting-room/consulting-room.module';
import { DoctorModule } from 'src/doctor/doctor.module';
import { PatientModule } from 'src/patient/patient.module';
import { forwardRef } from '@nestjs/common';
import { AuditoriasModule } from 'src/auditorias/auditorias.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AppointmentEntity]),
    UsersModule,
    AuditoriasModule,
    forwardRef(() => ConsultingRoomModule),
    forwardRef(() => DoctorModule),
    forwardRef(() => PatientModule),
  ],
  controllers: [AppointmentController],
  providers: [AppointmentService],
  exports: [AppointmentService],
})
export class AppointmentModule {}
