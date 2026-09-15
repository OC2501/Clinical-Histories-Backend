import { IsString, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSpecialtyDto {
  @ApiProperty({
    example: 'Historia Clínica Neumonológica',
    description: 'The name of the specialty template',
  })
  @IsString()
  name: string;

  @ApiProperty({ example: 'NEUMONOLOGIA', description: 'The specialty type' })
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
          | 'date'
          | 'rich-text';
        opciones?: string[];
        required: boolean;
        placeholder?: string;
        layout?: 'full' | 'half' | 'third';
      }>;
    }>;
  };

  @ApiPropertyOptional({
    example: 'uuid-of-doctor',
    description: 'Optional: ID of the doctor associated with this specialty',
  })
  @IsOptional()
  @IsUUID()
  doctorId?: string;
}
