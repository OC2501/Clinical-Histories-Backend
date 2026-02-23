import { Module } from '@nestjs/common';
import { ConsultingRoomService } from './consulting-room.service';
import { ConsultingRoomController } from './consulting-room.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConsultingRoomEntity } from './entities/consulting-room.entity';
import { ScheduleModule } from 'src/schedule/schedule.module';
import { UsersModule } from 'src/users/users.module';
import { forwardRef } from '@nestjs/common';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConsultingRoomEntity]),
    UsersModule,
    forwardRef(() => ScheduleModule),
  ],
  controllers: [ConsultingRoomController],
  providers: [ConsultingRoomService],
  exports: [ConsultingRoomService],
})
export class ConsultingRoomModule {}
