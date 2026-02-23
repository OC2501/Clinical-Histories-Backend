import { forwardRef, Module } from '@nestjs/common';
import { SpecialtyService } from './specialty.service';
import { SpecialtyController } from './specialty.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SpecialtyTemplateEntity } from './entities/specialty.entity';
import { DoctorModule } from 'src/doctor/doctor.module';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SpecialtyTemplateEntity]),
    forwardRef(() => DoctorModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [SpecialtyController],
  providers: [SpecialtyService],
  exports: [SpecialtyService],
})
export class SpecialtyModule {}
