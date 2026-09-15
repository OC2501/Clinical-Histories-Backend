import {
  IsEmail,
  IsString,
  MinLength,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { SystemRole, OrganizationRole } from '../../common/enums/roles';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'The email of the user',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'password123',
    description: 'The password of the user',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'The name of the user',
    minLength: 2,
  })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ enum: SystemRole, description: 'The role of the user' })
  @IsEnum(SystemRole)
  systemRole: SystemRole;

  @ApiProperty({
    enum: OrganizationRole,
    description: 'The org role',
    required: false,
  })
  @IsEnum(OrganizationRole)
  @IsOptional()
  organizationRole?: OrganizationRole;

  @ApiProperty({
    example: 'johndoe',
    description: 'The username of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  username?: string;
}
