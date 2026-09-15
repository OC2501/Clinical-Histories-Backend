import { Type } from 'class-transformer';
import {
  IsDateString,
  IsUUID,
  IsString,
  IsOptional,
  IsObject,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { FormDataDto } from 'src/common/dtos/formData/formData.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClinicalHistoryDto {
  @ApiProperty({
    example: '2023-10-27T10:00:00Z',
    description: 'The date of the clinical history creation',
  })
  @IsDateString()
  fecha: string;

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
    example: 'CARDIOLOGY',
    description: 'The specialty related to this history',
  })
  @IsString()
  specialty: string; // 'NEUMONOLOGIA', 'CARDIOLOGIA', etc.

  @ApiPropertyOptional({
    example: 'uuid-of-template',
    description: 'The template ID used for the history',
  })
  @IsOptional()
  @IsString()
  templateId?: string;

  @ApiPropertyOptional({
    type: () => FormDataDto,
    description: 'The form data associated with the clinical history',
  })
  @IsOptional()
  @IsObject()
  @ValidateNested() // Activa la validación profunda
  @Type(() => FormDataDto)
  formData?: FormDataDto;

  @ApiPropertyOptional({
    description: 'List of complementary exams and attached documents',
    type: 'array',
  })
  @IsOptional()
  @IsArray()
  documents?: any[];
}
