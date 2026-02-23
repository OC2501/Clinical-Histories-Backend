import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../common/enums/roles';
import { ApiProperty } from '@nestjs/swagger';
export class CreateAuthDto {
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
    
      @ApiProperty({ enum: UserRole })
      @IsEnum(UserRole)
      role: UserRole;
}
