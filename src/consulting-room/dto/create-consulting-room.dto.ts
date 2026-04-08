import {
  IsString,
  IsBoolean,
  IsOptional,
  MinLength,
  MaxLength,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateConsultingRoomDto {
  @ApiProperty({
    example: 'Room 101',
    description: 'The name of the consulting room',
    minLength: 3,
    maxLength: 100,
  })
  @IsString()
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede exceder los 100 caracteres' })
  nombre: string;

  @ApiPropertyOptional({
    example: 'First Floor, Building A',
    description: 'The location of the consulting room',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255, {
    message: 'La ubicación no puede exceder los 255 caracteres',
  })
  ubicacion?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the consulting room is available',
  })
  @IsBoolean()
  @IsOptional()
  disponible?: boolean;

  @ApiProperty({
    example: 'uuid-of-user',
    description:
      'The ID of the user (doctor/secretary) associated with the room',
  })
  @IsUUID()
  userId: string; // Para asociar la sala de consulta con un usuario específico (doctor/secretaria)
}
