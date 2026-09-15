import { Entity, Column, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { ConsultingRoomEntity } from '../../consulting-room/entities/consulting-room.entity';

@Entity('schedules')
export class ScheduleEntity extends BaseEntity {
  @Column()
  diaSemana: number; // 0-6 (Domingo-Sábado)

  @Column({ type: 'date', nullable: true })
  fecha?: string;

  @Column({ type: 'time' })
  horaInicio: string;

  @Column({ type: 'time' })
  horaFin: string;

  @ManyToOne(() => DoctorEntity, (doctor) => doctor.schedules)
  @JoinColumn({ name: 'doctorId' })
  doctor: DoctorEntity;

  @ManyToOne(
    () => ConsultingRoomEntity,
    (consultingRoom) => consultingRoom.schedules,
  )
  @JoinColumn({ name: 'consultingRoomId' })
  consultingRoom: ConsultingRoomEntity;
}
