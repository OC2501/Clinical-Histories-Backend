import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import {
  OrganizationPlanType,
  OrganizationRole,
} from '../../common/enums/roles';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  // Datos del Usuario
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  // Datos del Plan/Organización
  @ApiProperty({ enum: OrganizationPlanType })
  @IsEnum(OrganizationPlanType)
  planType: OrganizationPlanType;

  // Solo requeridos (o comunes) si es una Clínica
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  organizationName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  organizationType?: string; // Clínica general, etc.

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  organizationSize?: string; // 2-5 médicos, etc.

  @ApiPropertyOptional({ enum: OrganizationRole })
  @IsEnum(OrganizationRole)
  @IsOptional()
  organizationRole?: OrganizationRole; // Rol que asume el creador si es clínica
}
