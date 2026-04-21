import { BaseEntity } from '../../common/config/base.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { ConsultingRoomEntity } from '../../consulting-room/entities/consulting-room.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Status } from '../../common/enums/status';
import { OrganizationEntity } from '../../organization/entities/organization.entity';

@Entity('appointments')
export class AppointmentEntity extends BaseEntity {
  @Column({ type: 'timestamp' })
  startTime: Date;

  @Column({ type: 'timestamp' })
  endTime: Date;

  @Column({ default: Status.SCHEDULED }) // scheduled, completed, cancelled
  status: Status;

  @ManyToOne(() => PatientEntity, (patient) => patient.id)
  @JoinColumn({ name: 'patientId' })
  patient: PatientEntity;

  @ManyToOne(() => DoctorEntity, (doctor) => doctor.appointments)
  @JoinColumn({ name: 'doctorId' })
  doctor: DoctorEntity;

  @ManyToOne(() => ConsultingRoomEntity)
  @JoinColumn({ name: 'consultingRoomId' })
  consultingRoom: ConsultingRoomEntity;

  @ManyToOne(() => OrganizationEntity, (org) => org.appointments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  organization: OrganizationEntity;
}
