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
    type: () => FormDataDto,
    description: 'The form data associated with the clinical history',
  })
  @IsObject()
  @ValidateNested() // Activa la validación profunda
  @Type(() => FormDataDto)
  formData?: FormDataDto;
}
