import { Column, Entity, JoinColumn, OneToMany, OneToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { AppointmentEntity } from '../../appointment/entities/appointment.entity';
import { ScheduleEntity } from '../../schedule/entities/schedule.entity';
import { SpecialtyTemplateEntity } from '../../specialty/entities/specialty.entity';
import { ClinicalHistoryEntity } from '../../clinical-history/entities/clinical-history.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';
import { ManyToOne } from 'typeorm';
@Entity('doctors')
export class DoctorEntity extends BaseEntity {
  @OneToOne(() => UserEntity, (user) => user.doctorProfile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ nullable: true })
  specialty: string; // Ej. 'Neumonología', 'Cardiología'

  @Column({ nullable: true })
  licenseNumber: string;

  // Relaciones: Un doctor tiene muchos pacientes (a través de la historia clínica)
  @OneToMany(() => PatientEntity, (patient) => patient.doctor)
  patients: PatientEntity[];

  // Un doctor tiene muchas citas
  @OneToMany(() => AppointmentEntity, (appointment) => appointment.doctor)
  appointments: AppointmentEntity[];

  @OneToMany(() => ScheduleEntity, (schedule) => schedule.doctor)
  schedules: ScheduleEntity[];

  // Un doctor puede crear sus propias plantillas de formularios
  @OneToMany(() => SpecialtyTemplateEntity, (template) => template.doctor)
  specialtyTemplates: SpecialtyTemplateEntity[];

  @OneToMany(() => ClinicalHistoryEntity, (history) => history.doctor)
  clinicalHistories: ClinicalHistoryEntity[];

  @ManyToOne(() => OrganizationEntity, (org) => org.doctors, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  organization: OrganizationEntity;
}
