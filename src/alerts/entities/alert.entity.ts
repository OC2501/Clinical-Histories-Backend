import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { AlertReadEntity } from '../entities/alert-read.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';

export enum AlertType {
  INFO = 'INFO',
  WARNING = 'WARNING',
  DANGER = 'DANGER',
  SUCCESS = 'SUCCESS',
}

@Entity('alerts')
export class AlertEntity extends BaseEntity {
  @Column()
  title: string;

  @Column('text')
  message: string;

  @Column({
    type: 'enum',
    enum: AlertType,
    default: AlertType.INFO,
  })
  type: AlertType;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt?: Date;

  // Multi-tenant: la alerta pertenece a una organización
  @ManyToOne(() => OrganizationEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'organization_id' })
  organization?: OrganizationEntity;

  @Column({ name: 'organization_id', nullable: true })
  organizationId?: string;

  @OneToMany(() => AlertReadEntity, (read) => read.alert, { cascade: true })
  reads: AlertReadEntity[];
}
