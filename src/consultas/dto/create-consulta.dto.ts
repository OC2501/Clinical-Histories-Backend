import {
  IsString,
  IsOptional,
  IsUUID,
  IsEnum,
  IsBoolean,
  IsInt,
  IsDateString,
  Min,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoConsulta } from '../entities/consulta.entity';

export class CreateConsultaDto {
  @ApiProperty({
    example: '2026-08-31',
    description: 'Fecha de la consulta / chequeo diario',
  })
  @IsDateString()
  fecha: string;

  @ApiPropertyOptional({
    example: '08:30 AM',
    description: 'Hora de la atención médica',
  })
  @IsString()
  @IsOptional()
  hora?: string;

  @ApiProperty({
    example: 'uuid-del-paciente',
    description: 'ID del paciente atendido',
  })
  @IsUUID()
  patientId: string;

  @ApiPropertyOptional({
    example: 'uuid-del-doctor',
    description: 'ID del médico tratante (opcional si se infiere de la sesión)',
  })
  @ValidateIf((o) => o.doctorId !== null && o.doctorId !== undefined && o.doctorId !== '')
  @IsUUID()
  @IsOptional()
  doctorId?: string;

  @ApiPropertyOptional({
    example: 'uuid-de-enfermera',
    description: 'ID del enfermero/a evaluador/a responsable (opcional)',
  })
  @ValidateIf((o) => o.nurseId !== null && o.nurseId !== undefined && o.nurseId !== '')
  @IsUUID()
  @IsOptional()
  nurseId?: string;

  @ApiPropertyOptional({
    enum: TipoConsulta,
    default: TipoConsulta.CHEQUEO_RUTINA,
    description: 'Tipo de consulta o chequeo',
  })
  @IsEnum(TipoConsulta)
  @IsOptional()
  tipoConsulta?: TipoConsulta;

  @ApiProperty({
    example: 'Chequeo de tensión y evaluación general de rutina',
    description: 'Motivo principal de la consulta',
  })
  @IsString()
  motivoConsulta: string;

  @ApiPropertyOptional({
    example: 'Paciente refiere cefalea leve desde hace 24 horas',
    description: 'Síntomas actuales o evolución',
  })
  @IsString()
  @IsOptional()
  sintomas?: string;

  // === SIGNOS VITALES ===
  @ApiPropertyOptional({ example: '120/80', description: 'Presión Arterial' })
  @IsString()
  @IsOptional()
  presionArterial?: string;

  @ApiPropertyOptional({ example: '72', description: 'Frecuencia Cardíaca (bpm)' })
  @IsString()
  @IsOptional()
  frecuenciaCardiaca?: string;

  @ApiPropertyOptional({ example: '16', description: 'Frecuencia Respiratoria (rpm)' })
  @IsString()
  @IsOptional()
  frecuenciaRespiratoria?: string;

  @ApiPropertyOptional({ example: '36.5', description: 'Temperatura (°C)' })
  @IsString()
  @IsOptional()
  temperatura?: string;

  @ApiPropertyOptional({ example: '98', description: 'Saturación de Oxígeno (%)' })
  @IsString()
  @IsOptional()
  saturacionOxigeno?: string;

  @ApiPropertyOptional({ example: '70', description: 'Peso (kg)' })
  @IsString()
  @IsOptional()
  peso?: string;

  @ApiPropertyOptional({ example: '175', description: 'Altura (cm)' })
  @IsString()
  @IsOptional()
  altura?: string;

  @ApiPropertyOptional({ example: '22.8', description: 'Índice de Masa Corporal' })
  @IsString()
  @IsOptional()
  imc?: string;

  @ApiPropertyOptional({ example: '95 mg/dL', description: 'Glucemia capilar' })
  @IsString()
  @IsOptional()
  glucemia?: string;

  // === EVALUACIÓN Y DIAGNÓSTICO ===
  @ApiPropertyOptional({
    example: 'Normoconfigurado, ruidos cardíacos rítmicos sin soplos, campos pulmonares limpios.',
    description: 'Hallazgos del examen físico',
  })
  @IsString()
  @IsOptional()
  examenFisico?: string;

  @ApiPropertyOptional({
    example: 'Cefalea tensional / Chequeo preventivo normal',
    description: 'Diagnóstico principal',
  })
  @IsString()
  @IsOptional()
  diagnostico?: string;

  @ApiPropertyOptional({
    example: ['Hipertensión arterial controlada'],
    description: 'Diagnósticos secundarios',
  })
  @IsOptional()
  diagnosticosSecundarios?: string[];

  // === TRATAMIENTO Y CONDUCTA ===
  @ApiPropertyOptional({
    example: 'Acetaminofén 500mg VO cada 8 horas por 3 días si hay dolor.',
    description: 'Tratamiento, receta e indicaciones terapéuticas',
  })
  @IsString()
  @IsOptional()
  tratamiento?: string;

  @ApiPropertyOptional({
    example: 'Hematología completa, Perfil lipídico',
    description: 'Exámenes complementarios solicitados',
  })
  @IsString()
  @IsOptional()
  examenesSolicitados?: string;

  // === REPOSO MÉDICO ===
  @ApiPropertyOptional({ example: false, description: 'Indica si se otorga reposo médico' })
  @IsBoolean()
  @IsOptional()
  reposoMedico?: boolean;

  @ApiPropertyOptional({ example: 2, description: 'Días de reposo otorgados' })
  @IsInt()
  @Min(1)
  @IsOptional()
  diasReposo?: number;

  @ApiPropertyOptional({ example: '2026-08-31', description: 'Fecha inicio reposo' })
  @IsDateString()
  @IsOptional()
  fechaInicioReposo?: string;

  @ApiPropertyOptional({ example: '2026-09-02', description: 'Fecha fin reposo' })
  @IsDateString()
  @IsOptional()
  fechaFinReposo?: string;

  // === OBSERVACIONES Y CONTROL ===
  @ApiPropertyOptional({
    example: 'Mantener buena hidratación, control de presión arterial en 15 días.',
    description: 'Recomendaciones u observaciones generales',
  })
  @IsString()
  @IsOptional()
  observaciones?: string;

  @ApiPropertyOptional({ example: '2026-09-15', description: 'Fecha sugerida para próximo control' })
  @IsDateString()
  @IsOptional()
  proximoControl?: string;
}
