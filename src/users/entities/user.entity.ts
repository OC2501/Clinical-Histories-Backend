import {
  Entity,
  Column,
  OneToMany,
  OneToOne,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { SystemRole, OrganizationRole } from '../../common/enums/roles';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { ConfigurationEntity } from '../../configuration/entities/configuration.entity';
import { Exclude } from 'class-transformer';
import { ConsultingRoomEntity } from '../../consulting-room/entities/consulting-room.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';

@Entity('users')
export class UserEntity extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column({ unique: true, nullable: true })
  username?: string;

  @Exclude() // Para que no se exponga el password al serializar el usuario
  @Column()
  password: string; // Hash

  @Column()
  name: string;

  @Column({
    type: 'enum',
    enum: SystemRole,
    default: SystemRole.USER,
  })
  systemRole: SystemRole; // Control de acceso a nivel de plataforma (SaaS admin)

  @Column({
    type: 'enum',
    enum: OrganizationRole,
    nullable: true,
  })
  organizationRole: OrganizationRole; // Control de acceso dentro de su centro/clínica

  // Relación: A qué Organización (Centro o Consultorio) pertenece este usuario
  @ManyToOne(() => OrganizationEntity, (org) => org.users, {
    nullable: true, // Puede ser null mientras se registra o si es un superadmin sin clínica
    onDelete: 'CASCADE', // Si se elimina la organización, se eliminan sus usuarios
  })
  @JoinColumn({ name: 'organization_id' })
  organization: OrganizationEntity;

  // Relaciones
  @OneToOne(() => DoctorEntity, (doctor) => doctor.user)
  doctorProfile: DoctorEntity;

  @OneToMany(() => PatientEntity, (patient) => patient.createdBy)
  patients: PatientEntity[];

  @OneToMany(() => ConfigurationEntity, (configuration) => configuration.user)
  configurations: ConfigurationEntity[];

  @OneToMany(
    () => ConsultingRoomEntity,
    (consultingRoom) => consultingRoom.user,
  )
  consultingRooms: ConsultingRoomEntity[];

  @Column({ name: 'security_question_1', nullable: true })
  securityQuestion1?: string;

  @Exclude({ toPlainOnly: true })
  @Column({ name: 'security_answer_1', nullable: true, select: false })
  securityAnswer1?: string;

  @Column({ name: 'security_question_2', nullable: true })
  securityQuestion2?: string;

  @Exclude({ toPlainOnly: true })
  @Column({ name: 'security_answer_2', nullable: true, select: false })
  securityAnswer2?: string;

  @Column({ nullable: true, select: false })
  resetPasswordToken?: string;

  @Column({ nullable: true, type: 'timestamp', select: false })
  resetPasswordExpires?: Date;
}
