import { IsString, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSpecialtyDto {
  @ApiProperty({
    example: 'Cardiology Template',
    description: 'The name of the specialty template',
  })
  @IsString()
  name: string;

  @ApiProperty({ example: 'CARDIOLOGY', description: 'The specialty type' })
  @IsString()
  specialty: string;

  @ApiPropertyOptional({
    description: 'The structure of the specialty template',
    example: {
      secciones: [
        {
          titulo: 'General Information',
          campos: [
            {
              id: 'symptoms',
              label: 'Symptoms',
              tipo: 'textarea',
              required: true,
              layout: 'full',
            },
          ],
        },
      ],
    },
  })
  @IsOptional()
  estructura: {
    secciones: Array<{
      titulo: string;
      campos: Array<{
        id: string;
        label: string;
        tipo:
          | 'text'
          | 'textarea'
          | 'number'
          | 'select'
          | 'radio'
          | 'checkbox'
          | 'date';
        opciones?: string[];
        required: boolean;
        placeholder?: string;
        layout?: 'full' | 'half' | 'third';
      }>;
    }>;
  };

  @ApiProperty({
    example: 'uuid-of-doctor',
    description: 'The ID of the doctor associated with this specialty',
  })
  @IsUUID()
  doctorId: string;
}
