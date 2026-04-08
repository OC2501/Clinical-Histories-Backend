import {
  IsUUID,
  IsDateString,
  IsString,
  IsOptional,
  IsEnum,
  isDate,
  IsDate,
} from 'class-validator';
import { Status } from '../../common/enums/status';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAppointmentDto {
  @ApiProperty({
    example: 'uuid-of-patient',
    description: 'The ID of the patient',
  })
  @IsUUID()
  patientId: string;

  @ApiProperty({
    example: 'uuid-of-doctor',
    description: 'The ID of the doctor',
  })
  @IsUUID()
  doctorId: string;

  @ApiProperty({
    example: 'uuid-of-consulting-room',
    description: 'The ID of the consulting room',
  })
  @IsUUID()
  consultingRoomId: string;

  @ApiProperty({
    example: '2023-10-27T10:00:00Z',
    description: 'The start time of the appointment',
  })
  @Type(() => Date)
  @IsDate()
  startTime: Date;

  @ApiProperty({
    example: '2023-10-27T11:00:00Z',
    description: 'The end time of the appointment',
  })
  @Type(() => Date)
  @IsDate()
  endTime: Date;

  @ApiPropertyOptional({
    enum: Status,
    description: 'The status of the appointment',
  })
  @IsEnum(Status)
  @IsOptional()
  status?: Status;

  @ApiPropertyOptional({
    example: 'Regular checkup',
    description: 'The reason for the appointment',
  })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({
    example: 'Patient prefers morning appointments',
    description: 'Additional notes',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}
