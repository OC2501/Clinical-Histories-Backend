import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { AlertReadEntity } from '../entities/alert-read.entity';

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

  @OneToMany(() => AlertReadEntity, (read) => read.alert, { cascade: true })
  reads: AlertReadEntity[];
}
