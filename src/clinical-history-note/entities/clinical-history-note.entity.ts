import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { ClinicalHistoryEntity } from '../../clinical-history/entities/clinical-history.entity';
@Entity('clinical_history_notes')
export class ClinicalHistoryNoteEntity extends BaseEntity {
  @Column({ type: 'timestamp' })
  fecha: Date;

  @Column({ type: 'text' })
  estadoSubjetivo: string;

  @Column({ type: 'text', nullable: true })
  objetivo: string;

  @Column({ type: 'text', nullable: true })
  diagnostico: string;

  @Column({ type: 'text', nullable: true })
  tratamientoActual: string;

  @Column({ type: 'jsonb', nullable: true })
  seguimiento: Record<string, any>; // Aquí va todo lo específico del seguimiento

  @Column({ type: 'jsonb', nullable: true })
  planAjustado: any;

  @Column({ type: 'timestamp', nullable: true })
  proximaCita: Date;

  @Column({ default: false })
  isDischarge: boolean;
  
  @Column({ type: 'varchar', nullable: true })
  horaCita: string;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'" })
  documents: Array<{
    id: string;
    name: string;
    url: string;
    fileType: string;
    size: number;
    category: string;
    createdAt: string;
    noteId?: string;
    clinicalHistoryId?: string;
  }>;

  @ManyToOne(() => ClinicalHistoryEntity, (history) => history.notes)
  @JoinColumn({ name: 'clinicalHistoryId' })
  clinicalHistory: ClinicalHistoryEntity;
}
