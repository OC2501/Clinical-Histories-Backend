import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { OrganizationPlanType } from '../../common/enums/roles';
import { UserEntity } from '../../users/entities/user.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { ConsultingRoomEntity } from '../../consulting-room/entities/consulting-room.entity';
import { SpecialtyTemplateEntity } from '../../specialty/entities/specialty.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { AppointmentEntity } from '../../appointment/entities/appointment.entity';

@Entity('organizations')
export class OrganizationEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string; // Nombre del consultorio o clínica

  @Column({ type: 'varchar', length: 150, nullable: true })
  type: string; // Clínica general, Unidad médica, Especialidades, etc.

  @Column({ type: 'varchar', length: 50, nullable: true })
  size: string; // Cantidad de médicos: 2-5, 6-20, etc.

  @Column({
    type: 'enum',
    enum: OrganizationPlanType,
    default: OrganizationPlanType.INDEPENDENT,
  })
  planType: OrganizationPlanType;

  // Un centro/organización tiene muchos usuarios (empleados/médicos/dueños)
  @OneToMany(() => UserEntity, (user) => user.organization)
  users: UserEntity[];

  // Un centro tiene muchos pacientes
  @OneToMany(() => PatientEntity, (patient) => patient.organization)
  patients: PatientEntity[];

  // Un centro tiene muchos consultorios físicos
  @OneToMany(() => ConsultingRoomEntity, (room) => room.organization)
  consultingRooms: ConsultingRoomEntity[];

  // Un centro define sus especialidades disponibles
  @OneToMany(
    () => SpecialtyTemplateEntity,
    (specialty) => specialty.organization,
  )
  specialties: SpecialtyTemplateEntity[];

  // Un centro tiene muchos perfiles de doctores
  @OneToMany(() => DoctorEntity, (doctor) => doctor.organization)
  doctors: DoctorEntity[];

  @OneToMany(() => AppointmentEntity, (appointment) => appointment.organization)
  appointments: AppointmentEntity[];

  @Column({ type: 'boolean', default: false })
  allowAdminAudit: boolean; // Permite que otros ADMINs (no solo OWNER) vean auditorías
}
