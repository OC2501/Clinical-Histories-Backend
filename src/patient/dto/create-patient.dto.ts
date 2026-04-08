import {
  IsString,
  IsDateString,
  IsOptional,
  IsUUID,
  IsEmail,
  IsEnum,
  IsDate,
} from 'class-validator';
import { Gender } from '../../common/enums/gender';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePatientDto {
  @ApiProperty({
    example: 'Jane',
    description: 'The first name of the patient',
  })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'The last name of the patient' })
  @IsString()
  lastName: string;

  @ApiProperty({
    example: '1990-01-01',
    description: 'The birth date of the patient',
  })
  @Type(() => Date)
  @IsDate()
  birthDate: Date;

  @ApiProperty({ enum: Gender, description: 'The gender of the patient' })
  @IsString()
  @IsEnum(Gender)
  gender: Gender;

  @ApiPropertyOptional({
    example: '+1234567890',
    description: 'The phone number of the patient',
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({
    example: 'patient@example.com',
    description: 'The email of the patient',
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({
    example: '123 Main St',
    description: 'The address of the patient',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({
    example: '123456789',
    description: 'The identification number of the patient',
  })
  @IsString()
  @IsOptional()
  identificationNumber?: string;

  @ApiProperty({
    example: 'uuid-of-doctor',
    description: 'The ID of the doctor assigned to the patient',
  })
  @IsUUID()
  doctorId: string; // Doctor asignado
}
