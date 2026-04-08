import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { FieldType, FieldLayout } from 'src/common/enums/fieldstype';

export class TemplateFieldDto {
  @IsString()
  id: string;

  @IsString()
  label: string;

  @IsEnum(FieldType)
  tipo: FieldType;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  opciones?: string[];

  @IsBoolean()
  required: boolean;

  @IsString()
  @IsOptional()
  placeholder?: string;

  @IsEnum(FieldLayout)
  @IsOptional()
  layout?: FieldLayout;
}

export class TemplateSectionDto {
  @IsString()
  titulo: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TemplateFieldDto)
  campos: TemplateFieldDto[];
}
