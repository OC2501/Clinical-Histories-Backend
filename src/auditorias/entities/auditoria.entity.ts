import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';

@Entity('auditorias')
export class AuditoriaEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  accion: string; // CREATE, UPDATE, DELETE, LOGIN, etc.

  @Column({ type: 'varchar', length: 100 })
  entidad: string; // PACIENTE, CITA, HISTORIA, etc.

  @Column({ type: 'varchar', nullable: true })
  entidadId: string | null; // ID del recurso afectado

  @Column({ type: 'text' })
  descripcion: string; // "El usuario X actualizó al paciente Y"

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  usuario: UserEntity;

  @ManyToOne(() => OrganizationEntity)
  @JoinColumn({ name: 'organization_id' })
  organizacion: OrganizationEntity;

  @Column({ type: 'varchar', length: 50, nullable: true })
  ip: string;
}
