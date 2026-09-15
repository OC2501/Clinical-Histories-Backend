import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { AppointmentEntity } from '../../appointment/entities/appointment.entity';
import { Gender } from '../../common/enums/gender';
import { PatientStatus } from '../../common/enums/patient-status';
import { PatientType, RelationshipType } from '../../common/enums/patient-type';
import { ClinicalHistoryEntity } from '../../clinical-history/entities/clinical-history.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';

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

  @Column({
    type: 'enum',
    enum: PatientType,
    default: PatientType.TITULAR,
  })
  patientType: PatientType;

  @Column({
    type: 'enum',
    enum: RelationshipType,
    nullable: true,
  })
  relationship: RelationshipType;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  address: string;

  @Column({ unique: true, nullable: true })
  identificationNumber: string; // Cédula

  @Column({ nullable: true })
  photoUrl: string;

  @Column({ type: 'jsonb', nullable: true })
  documents: Array<{
    id: string;
    name: string;
    url: string;
    fileType: string;
    size: number;
    category: string;
    createdAt: string;
  }>;

  // Trabajador titular al que pertenece este beneficiario/familiar (si aplica)
  @ManyToOne(() => PatientEntity, (patient) => patient.familyMembers, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'titular_id' })
  titular: PatientEntity;

  // Núcleo familiar / cargas familiares de este titular (si aplica)
  @OneToMany(() => PatientEntity, (patient) => patient.titular)
  familyMembers: PatientEntity[];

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

  @Column({ nullable: true })
  gerencia: string;

  @Column({ nullable: true })
  cargo: string;
}

