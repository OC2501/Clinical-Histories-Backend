import { IsString, IsUUID, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDoctorDto {
  @ApiProperty({
    example: 'uuid-of-user',
    description: 'The ID of the existing user to be promoted to doctor',
  })
  @IsUUID()
  userId: string; // ID del usuario existente

  @ApiPropertyOptional({
    example: 'Cardiology',
    description: 'The specialty of the doctor',
  })
  @IsString()
  @IsOptional()
  specialty?: string;

  @ApiPropertyOptional({
    example: 'LIC-12345',
    description: 'The license number of the doctor',
  })
  @IsString()
  @IsOptional()
  licenseNumber?: string;
}
