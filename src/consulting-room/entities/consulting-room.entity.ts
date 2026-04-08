import { Entity, Column, OneToMany, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { ScheduleEntity } from '../../schedule/entities/schedule.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('consulting_rooms')
export class ConsultingRoomEntity extends BaseEntity {
  @Column()
  nombre: string;

  @Column({ nullable: true })
  ubicacion: string;

  @Column({ default: true })
  disponible: boolean;

  @OneToMany(() => ScheduleEntity, (schedule) => schedule.consultingRoom)
  schedules: ScheduleEntity[];

  @ManyToOne(() => UserEntity, (user) => user.consultingRooms, { eager: false })
  user: UserEntity;
}
