import {
  IsDateString,
  IsString,
  IsUUID,
  IsOptional,
  IsObject,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClinicalHistoryNoteDto {
  @ApiProperty({
    example: '2023-10-27T10:00:00Z',
    description: 'The date of the note',
  })
  @IsDateString()
  fecha: string;

  @ApiProperty({
    example: 'Patient reports feeling better',
    description: 'Subjective status of the patient',
  })
  @IsString()
  estadoSubjetivo: string;

  @ApiPropertyOptional({
    example: 'BP 120/80, HR 80, no signs of distress',
    description: 'Objective status of the patient (vital signs, physical exam)',
  })
  @IsString()
  @IsOptional()
  objetivo?: string;

  @ApiPropertyOptional({
    example: 'Acute bronchitis',
    description: 'Diagnosis for the current visit',
  })
  @IsString()
  @IsOptional()
  diagnostico?: string;

  @ApiPropertyOptional({
    example: 'Amoxicillin 500mg every 8 hours',
    description: 'Current treatment plan',
  })
  @IsString()
  @IsOptional()
  tratamientoActual?: string;

  @ApiPropertyOptional({
    example: 'Reduced coughing',
    description: 'Changes in symptoms',
  })
  @IsString()
  @IsOptional()
  cambiosSintomas?: string;

  @ApiPropertyOptional({
    example: { weight: 75, bp: '120/80' },
    description: 'Follow-up data',
  })
  @IsObject()
  @IsOptional()
  seguimiento?: Record<string, any>;

  @ApiPropertyOptional({
    example: { medication: 'Continue current medication' },
    description: 'Adjusted plan',
  })
  @IsObject()
  @IsOptional()
  planAjustado?: Record<string, any>;

  @ApiPropertyOptional({
    example: '2023-11-27T10:00:00Z',
    description: 'Date of the next appointment',
  })
  @IsDateString()
  @IsOptional()
  proximaCita?: string;

  @ApiProperty({
    example: 'uuid-of-clinical-history',
    description: 'The ID of the clinical history this note belongs to',
  })
  @IsUUID()
  clinicalHistoryId: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether this note marks a medical discharge',
  })
  @IsOptional()
  isDischarge?: boolean;

  @ApiPropertyOptional({
    example: '14:30',
    description: 'Time for the next appointment',
  })
  @IsString()
  @IsOptional()
  horaCita?: string;

  @ApiPropertyOptional({
    example: 'uuid-of-consulting-room',
    description: 'The ID of the consulting room for the next appointment',
  })
  @IsUUID()
  @IsOptional()
  consultingRoomId?: string;

  @ApiPropertyOptional({
    description: 'Attached complementary exams / documents',
  })
  @IsArray()
  @IsOptional()
  documents?: any[];
}
