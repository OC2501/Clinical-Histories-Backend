import { Entity, Column, OneToMany, OneToOne } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { UserRole } from '../../common/enums/roles';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { PatientEntity } from '../../patient/entities/patient.entity';
import { ConfigurationEntity } from '../../configuration/entities/configuration.entity';
import { Exclude } from 'class-transformer';
import { ConsultingRoomEntity } from '../../consulting-room/entities/consulting-room.entity';

@Entity('users')
export class UserEntity extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Exclude() // Para que no se exponga el password al serializar el usuario
  @Column()
  password: string; // Hash

  @Column()
  name: string;

  @Column()
  role: UserRole; // Para control de acceso

  // Relaciones: Un usuario puede ser un doctor (si su rol es 'doctor')
  @OneToOne(() => DoctorEntity, (doctor) => doctor.user)
  doctorProfile: DoctorEntity;

  // Un usuario (secretaria/doctor) puede haber creado muchos pacientes
  @OneToMany(() => PatientEntity, (patient) => patient.createdBy)
  patients: PatientEntity[];

  @OneToMany(() => ConfigurationEntity, (configuration) => configuration.user)
  configurations: ConfigurationEntity[];

  @OneToMany(
    () => ConsultingRoomEntity,
    (consultingRoom) => consultingRoom.user,
  )
  consultingRooms: ConsultingRoomEntity[];
}
