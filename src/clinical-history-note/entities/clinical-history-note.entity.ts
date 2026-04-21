import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { ClinicalHistoryEntity } from '../../clinical-history/entities/clinical-history.entity';
@Entity('clinical_history_notes')
export class ClinicalHistoryNoteEntity extends BaseEntity {
  @Column({ type: 'date' })
  fecha: Date;

  @Column({ type: 'text' })
  estadoSubjetivo: string;

  @Column({ type: 'jsonb', nullable: true })
  seguimiento: Record<string, any>; // Aquí va todo lo específico del seguimiento

  @Column({ type: 'jsonb', nullable: true })
  planAjustado: any;

  @Column({ type: 'date', nullable: true })
  proximaCita: Date;

  @Column({ default: false })
  isDischarge: boolean;

  @ManyToOne(() => ClinicalHistoryEntity, (history) => history.notes)
  @JoinColumn({ name: 'clinicalHistoryId' })
  clinicalHistory: ClinicalHistoryEntity;
}
