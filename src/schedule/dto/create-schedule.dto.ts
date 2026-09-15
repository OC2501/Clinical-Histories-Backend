import {
  IsNumber,
  IsString,
  IsBoolean,
  IsUUID,
  IsOptional,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateScheduleDto {
  @ApiProperty({
    description: 'El día de la semana (0=Domingo, 6=Sábado)',
    example: 1,
    minimum: 0,
    maximum: 6,
  })
  @IsNumber()
  @Min(0, { message: 'El día debe ser entre 0 (Domingo) y 6 (Sábado)' })
  @Max(6, { message: 'El día debe ser entre 0 (Domingo) y 6 (Sábado)' })
  diaSemana: number;

  @ApiProperty({
    description: 'Fecha específica para el horario (opcional)',
    example: '2026-08-31',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe estar en formato YYYY-MM-DD' })
  fecha?: string;

  @ApiProperty({
    description: 'Hora de inicio en formato HH:MM',
    example: '08:00',
    pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'La hora debe estar en formato HH:MM (ej. 09:00, 14:30)',
  })
  horaInicio: string;

  @ApiProperty({
    description: 'Hora de fin en formato HH:MM',
    example: '17:00',
    pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'La hora debe estar en formato HH:MM (ej. 09:00, 14:30)',
  })
  horaFin: string;

  @ApiProperty({ description: 'ID del doctor', example: 'uuid-del-doctor' })
  @IsUUID()
  doctorId: string;

  @ApiProperty({
    description: 'ID del consultorio',
    example: 'uuid-del-consultorio',
  })
  @IsUUID()
  consultingRoomId: string;
}
