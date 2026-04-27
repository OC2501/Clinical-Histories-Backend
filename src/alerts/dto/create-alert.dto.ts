import { IsEnum, IsNotEmpty, IsOptional, IsString, IsDateString } from 'class-validator';
import { AlertType } from '../entities/alert.entity';

export class CreateAlertDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsEnum(AlertType)
  @IsOptional()
  type?: AlertType;

  @IsDateString()
  @IsOptional()
  expiresAt?: string;
}
