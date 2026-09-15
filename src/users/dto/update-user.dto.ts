import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import { IsString, IsOptional } from 'class-validator';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsString()
  @IsOptional()
  securityQuestion1?: string;

  @IsString()
  @IsOptional()
  securityAnswer1?: string;

  @IsString()
  @IsOptional()
  securityQuestion2?: string;

  @IsString()
  @IsOptional()
  securityAnswer2?: string;
}
