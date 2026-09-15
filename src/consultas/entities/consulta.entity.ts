import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';
import { UserEntity } from '../../users/entities/user.entity';

export enum TipoConsulta {
  CHEQUEO_RUTINA = 'CHEQUEO_RUTINA',
  CONTROL = 'CONTROL',
  CURATIVA = 'CURATIVA',
  EMERGENCIA = 'EMERGENCIA',
  OCUPACIONAL = 'OCUPACIONAL',
  OTRO = 'OTRO',
}

@Entity('consultas')
export class ConsultaEntity extends BaseEntity {
  @Column({ type: 'date' })
  fecha: Date;

  @Column({ type: 'varchar', length: 20, nullable: true })
  hora: string;

  @Column({
    type: 'enum',
    enum: TipoConsulta,
    default: TipoConsulta.CHEQUEO_RUTINA,
  })
  tipoConsulta: TipoConsulta;

  @Column({ type: 'text' })
  motivoConsulta: string;

  @Column({ type: 'text', nullable: true })
  sintomas: string;

  // === SIGNOS VITALES / TRIAJE ===
  @Column({ type: 'varchar', length: 20, nullable: true })
  presionArterial: string; // ej: 120/80

  @Column({ type: 'varchar', length: 20, nullable: true })
  frecuenciaCardiaca: string; // bpm

  @Column({ type: 'varchar', length: 20, nullable: true })
  frecuenciaRespiratoria: string; // rpm

  @Column({ type: 'varchar', length: 20, nullable: true })
  temperatura: string; // °C

  @Column({ type: 'varchar', length: 20, nullable: true })
  saturacionOxigeno: string; // %

  @Column({ type: 'varchar', length: 20, nullable: true })
  peso: string; // kg

  @Column({ type: 'varchar', length: 20, nullable: true })
  altura: string; // cm

  @Column({ type: 'varchar', length: 20, nullable: true })
  imc: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  glucemia: string; // mg/dL

  // === EVALUACIÓN CLÍNICA Y DIAGNÓSTICO ===
  @Column({ type: 'text', nullable: true })
  examenFisico: string;

  @Column({ type: 'text', nullable: true })
  diagnostico: string;

  @Column('simple-array', { nullable: true })
  diagnosticosSecundarios: string[];

  // === TRATAMIENTO Y CONDUCTA ===
  @Column({ type: 'text', nullable: true })
  tratamiento: string; // Indicaciones farmacológicas / Receta

  @Column({ type: 'text', nullable: true })
  examenesSolicitados: string; // Paraclínicos o laboratorios

  // === REPOSO MÉDICO / INCAPACIDAD TEMPORAL ===
  @Column({ type: 'boolean', default: false })
  reposoMedico: boolean;

  @Column({ type: 'int', nullable: true })
  diasReposo: number;

  @Column({ type: 'date', nullable: true })
  fechaInicioReposo: Date;

  @Column({ type: 'date', nullable: true })
  fechaFinReposo: Date;

  // === SEGUIMIENTO Y OBSERVACIONES ===
  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'date', nullable: true })
  proximoControl: Date;

  // === RELACIONES ===
  @ManyToOne(() => PatientEntity, { onDelete: 'CASCADE', eager: false })
  @JoinColumn({ name: 'patient_id' })
  patient: PatientEntity;

  @ManyToOne(() => DoctorEntity, { onDelete: 'SET NULL', eager: false, nullable: true })
  @JoinColumn({ name: 'doctor_id' })
  doctor: DoctorEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', eager: false, nullable: true })
  @JoinColumn({ name: 'nurse_id' })
  nurse: UserEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', eager: false, nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: UserEntity;

  @ManyToOne(() => OrganizationEntity, { onDelete: 'CASCADE', eager: false })
  @JoinColumn({ name: 'organization_id' })
  organization: OrganizationEntity;
}
