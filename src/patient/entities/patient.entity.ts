import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { AppointmentEntity } from '../../appointment/entities/appointment.entity';
import { Gender } from '../../common/enums/gender';
import { PatientStatus } from '../../common/enums/patient-status';
import { ClinicalHistoryEntity } from '../../clinical-history/entities/clinical-history.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';
import { JoinColumn } from 'typeorm';
@Entity('patients')
export class PatientEntity extends BaseEntity {
  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ type: 'date' })
  birthDate: Date;

  @Column({ type: 'enum', enum: Gender })
  gender: Gender;

  @Column({ type: 'enum', enum: PatientStatus, default: PatientStatus.ACTIVE })
  status: PatientStatus;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  address: string;

  @Column({ unique: true, nullable: true })
  identificationNumber: string; // Cédula

  // QUIEN LO CREO (Usuario que lo dio de alta, puede ser secretaria)
  @ManyToOne(() => UserEntity, (user) => user.patients)
  createdBy: UserEntity;

  // A QUIEN PERTENECE (Doctor asignado)
  @ManyToOne(() => DoctorEntity, (doctor) => doctor.patients, {
    onDelete: 'SET NULL',
  })
  doctor: DoctorEntity;

  // Historiales clínicos de este paciente
  @OneToMany(() => ClinicalHistoryEntity, (history) => history.patient)
  clinicalHistories: ClinicalHistoryEntity[];

  // Citas del paciente
  @OneToMany(() => AppointmentEntity, (appointment) => appointment.patient)
  appointments: AppointmentEntity[];

  // Organización a la que pertenece el paciente
  @ManyToOne(() => OrganizationEntity, (org) => org.patients, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  organization: OrganizationEntity;
}
