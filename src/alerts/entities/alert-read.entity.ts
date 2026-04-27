import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AlertEntity } from './alert.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('alert_reads')
export class AlertReadEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => AlertEntity, (alert) => alert.reads, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'alert_id' })
  alert: AlertEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'alert_id' })
  alertId: string;

  @Column({ name: 'user_id' })
  userId: string;

  @CreateDateColumn({ type: 'timestamp' })
  readAt: Date;
}
