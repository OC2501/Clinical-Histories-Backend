// entities/clinical-history.entity.ts
import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { ClinicalHistoryNoteEntity } from '../../clinical-history-note/entities/clinical-history-note.entity';

@Entity('clinical_histories')
export class ClinicalHistoryEntity extends BaseEntity {
  @Column({ type: 'date' })
  fecha: Date;

  @Column()
  specialty: string; // 'NEUMONOLOGIA', 'CARDIOLOGIA', 'PEDIATRIA', etc.

  @Column({ nullable: true })
  templateId: string; // ID de la plantilla usada (opcional)

  // === CAMPOS COMUNES A TODAS LAS ESPECIALIDADES ===
  @Column({ type: 'text', nullable: true })
  motivoConsulta: string;

  @Column({ type: 'text', nullable: true })
  enfermedadActual: string;

  @Column({ type: 'jsonb', nullable: true })
  antecedentesPersonales: any; // Estructura común pero flexible

  @Column({ type: 'jsonb', nullable: true })
  antecedentesFamiliares: any;

  @Column({ type: 'jsonb', nullable: true })
  habitos: any;

  @Column({ type: 'jsonb', nullable: true })
  examenFisico: {
    signosVitales: any;
    hallazgosPorSistema: Record<string, any>; // Aquí va lo específico por especialidad
  };

  // === CAMPOS ESPECÍFICOS POR ESPECIALIDAD (TODO EN JSONB) ===
  @Column({ type: 'jsonb', nullable: true })
  datosEspecificos: Record<string, any>; // Aquí va TODO lo específico de la especialidad

  // === DIAGNÓSTICOS (común) ===
  @Column('simple-array', { nullable: true })
  diagnosticos: string[];

  // === PLAN (común pero flexible) ===
  @Column({ type: 'jsonb', nullable: true })
  planManejo: any;

  // === EXÁMENES COMPLEMENTARIOS Y DOCUMENTOS ADJUNTOS ===
  @Column({ type: 'jsonb', nullable: true })
  documents: Array<{
    id: string;
    name: string;
    url: string;
    fileType: string;
    size: number;
    category: string;
    createdAt: string;
  }>;

  // === RELACIONES ===
  @ManyToOne(() => PatientEntity, (patient) => patient.clinicalHistories)
  @JoinColumn({ name: 'patientId' })
  patient: PatientEntity;

  @ManyToOne(() => DoctorEntity, (doctor) => doctor.clinicalHistories)
  @JoinColumn({ name: 'doctorId' })
  doctor: DoctorEntity;

  @OneToMany(() => ClinicalHistoryNoteEntity, (note) => note.clinicalHistory, {
    cascade: true,
  })
  notes: ClinicalHistoryNoteEntity[];
}
