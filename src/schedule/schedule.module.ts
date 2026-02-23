import { Module } from '@nestjs/common';
import { ScheduleService } from './schedule.service';
import { ScheduleController } from './schedule.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleEntity } from './entities/schedule.entity';
import { UsersModule } from 'src/users/users.module';
import { DoctorModule } from 'src/doctor/doctor.module';
import { ConsultingRoomModule } from 'src/consulting-room/consulting-room.module';
import { forwardRef } from '@nestjs/common';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScheduleEntity]),
    UsersModule,
    forwardRef(() =>  DoctorModule),
    forwardRef(() =>  ConsultingRoomModule),

  ],
  controllers: [ScheduleController],
  providers: [ScheduleService],
  exports: [ScheduleService],
})
export class ScheduleModule {}
