import { IsString, IsOptional, IsObject, IsArray } from 'class-validator';

// Creamos una clase para la estructura interna
export class FormDataDto {
  @IsString()
  @IsOptional()
  motivoConsulta?: string;

  @IsString()
  @IsOptional()
  enfermedadActual?: string;

  @IsObject()
  @IsOptional()
  antecedentesPersonales?: Record<string, any>;

  @IsArray()
  @IsOptional()
  diagnosticos?: string[];
  
  @IsObject()
  @IsOptional()
  planManejo?: Record<string, any>;

  @IsObject()
  @IsOptional()
  datosEspecificos?: Record<string, any>;

  @IsObject()
  @IsOptional()
  habitos?: Record<string, any>;

  @IsObject()
  @IsOptional()
  examenFisico?: Record<string, any>;
}