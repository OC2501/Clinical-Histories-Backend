import { IsString, IsOptional, IsObject, IsArray } from 'class-validator';

// Creamos una clase para la estructura interna
export class FormDataDto {
  @IsString()
  @IsOptional()
  motivoConsulta?: string;

  @IsString()
  @IsOptional()
  enfermedadActual?: string;

  @IsOptional()
  antecedentesPersonales?: string | Record<string, any>;

  @IsOptional()
  @IsString()
  antecedentesFamiliares?: string;

  @IsArray()
  @IsOptional()
  diagnosticos?: string[];

  @IsObject()
  @IsOptional()
  planManejo?: Record<string, any>;

  @IsObject()
  @IsOptional()
  datosEspecificos?: Record<string, any>;

  @IsOptional()
  habitos?: string | Record<string, any>;

  @IsObject()
  @IsOptional()
  examenFisico?: Record<string, any>;
}
