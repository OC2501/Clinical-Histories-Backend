import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('configurations')
export class ConfigurationEntity extends BaseEntity {
  @Column({ unique: true })
  clave: string;

  @Column({ type: 'json' })
  valor: Record<string, any>;

  @Column({ nullable: true })
  descripcion: string;

  @ManyToOne(() => UserEntity, (user) => user.configurations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;
}
