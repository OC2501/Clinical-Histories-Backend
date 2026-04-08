import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppointmentEntity } from './entities/appointment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { DoctorService } from 'src/doctor/doctor.service';
import { PatientService } from 'src/patient/patient.service';
import { ConsultingRoomService } from 'src/consulting-room/consulting-room.service';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';

@Injectable()
export class AppointmentService {
  constructor(
    @InjectRepository(AppointmentEntity)
    private readonly appointmentRepository: Repository<AppointmentEntity>,
    private readonly doctorService: DoctorService,
    private readonly patientService: PatientService,
    private readonly consultingRoomService: ConsultingRoomService,
    private readonly usersService: UsersService,
  ) { }

  async create(createAppointmentDto: CreateAppointmentDto, authUserId: string) {
    const { doctorId, patientId, consultingRoomId, ...rest } =
      createAppointmentDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user)
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });

      const doctorProfile = user.doctorProfile;
      let finalDoctorId = doctorId;

      if (doctorProfile) {
        finalDoctorId = doctorProfile.id;
      }

      const doctor = await this.doctorService.findOne(finalDoctorId);
      if (!doctor) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Doctor not found!',
        });
      }
      const patient = await this.patientService.findOne(
        patientId,
        user as unknown as UserPayload,
      );
      if (!patient) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found!',
        });
      }

      // Optional: ensure patient is assigned to the given doctor
      if (patient.doctor && patient.doctor.id !== finalDoctorId) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not assigned to the specified doctor',
        });
      }

      const consultingRoom = await this.consultingRoomService.findOne(
        consultingRoomId,
        user as unknown as UserPayload,
      );
      if (!consultingRoom) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting Room not found!',
        });
      }

      const appointment = await this.appointmentRepository.save({
        ...rest,
        doctor: { id: finalDoctorId },
        patient: { id: patientId },
        consultingRoom: { id: consultingRoomId },
      } as any);

      if (!appointment) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Appointment not created!',
        });
      }

      return appointment;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { id: userId, role } = user;

    try {
      const qb = this.appointmentRepository
        .createQueryBuilder('appointment')
        .where({ isActive: true })
        .leftJoinAndSelect('appointment.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_alias')
        .leftJoinAndSelect('appointment.patient', 'patient')
        .leftJoinAndSelect('appointment.consultingRoom', 'consultingRoom')
        .take(limit)
        .skip(skip);

      if (role !== 'ADMIN') {
        qb.andWhere('user_alias.id = :userId', { userId });
      }

      const [data, total] = await qb.getManyAndCount();

      const lastPage = Math.ceil(total / limit);

      return {
        data,
        total,
        page,
        limit,
        lastPage,
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findOne(id: string, user: UserPayload) {
    const { id: userId, role } = user;
    try {
      const qb = this.appointmentRepository
        .createQueryBuilder('appointment')
        .where('appointment.id = :id AND appointment.isActive = :isActive', { id, isActive: true })
        .leftJoinAndSelect('appointment.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_alias')
        .leftJoinAndSelect('appointment.patient', 'patient')
        .leftJoinAndSelect('appointment.consultingRoom', 'consultingRoom');

      if (role !== 'ADMIN') {
        qb.andWhere('user_alias.id = :userId', { userId });
      }

      const appointment = await qb.getOne();

      if (!appointment) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Appointment not found',
        });
      }

      return appointment;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateAppointmentDto: UpdateAppointmentDto,
    user: UserPayload,
  ) {
    try {
      // Verificar propiedad
      await this.findOne(id, user);

      const result = await this.appointmentRepository.update(
        { id, isActive: true },
        updateAppointmentDto,
      );
      if (result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Appointment not found',
        });
      }

      return await this.findOne(id, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      // Verificar propiedad
      const appointment = await this.findOne(id, user);

      const result = await this.appointmentRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Appointment not found',
        });
      }

      return { ...appointment, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
