import { IsNotEmpty, IsString, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifySecurityAnswersDto {
  @ApiProperty({ description: 'The email or username of the user' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ description: 'The answer to the first security question' })
  @IsString()
  @IsNotEmpty()
  answer1: string;

  @ApiProperty({ description: 'The answer to the second security question' })
  @IsString()
  @IsNotEmpty()
  answer2: string;

  @ApiProperty({ description: 'The action being performed: password, username, or email' })
  @IsString()
  @IsIn(['password', 'username', 'email'])
  action: 'password' | 'username' | 'email';
}
