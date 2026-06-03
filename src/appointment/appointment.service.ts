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
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';
import { AuditoriasService } from 'src/auditorias/auditorias.service';

@Injectable()
export class AppointmentService {
  constructor(
    @InjectRepository(AppointmentEntity)
    private readonly appointmentRepository: Repository<AppointmentEntity>,
    private readonly doctorService: DoctorService,
    private readonly patientService: PatientService,
    private readonly consultingRoomService: ConsultingRoomService,
    private readonly usersService: UsersService,
    private readonly auditoriasService: AuditoriasService,
  ) {}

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

      // Solo verificar si el paciente tiene un doctor asignado que sea diferente al solicitado
      // Si patient.doctor es null (paciente sin doctor asignado), se permite la cita
      if (patient.doctor && patient.doctor.id !== finalDoctorId) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'El paciente no está asignado al doctor especificado',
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
        organization: { id: user['organization']?.id },
      } as any);

      if (!appointment) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Appointment not created!',
        });
      }

      if (appointment && !Array.isArray(appointment)) {
        const formattedDate = new Date(appointment.startTime).toLocaleString(
          'es-ES',
          {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          },
        );

        await this.auditoriasService.record(
          user,
          user.organization,
          'CREATE',
          'CITA',
          appointment.id,
          `Se agendó una cita para el paciente ${patient.firstName} ${patient.lastName} el día ${formattedDate}`,
        );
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
    const { id: userId, systemRole, organizationRole } = user;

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

      // 1. Filtrado por organización
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('appointment.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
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
    const { id: userId, systemRole, organizationRole } = user;
    try {
      const qb = this.appointmentRepository
        .createQueryBuilder('appointment')
        .where('appointment.id = :id AND appointment.isActive = :isActive', {
          id,
          isActive: true,
        })
        .leftJoinAndSelect('appointment.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_alias')
        .leftJoinAndSelect('appointment.patient', 'patient')
        .leftJoinAndSelect('appointment.consultingRoom', 'consultingRoom');

      // 1. Filtrado por organización
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('appointment.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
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
      const existing = await this.findOne(id, user);

      const result = await this.appointmentRepository.update(
        { id, isActive: true },
        updateAppointmentDto,
      );

      if (result.affected && result.affected > 0) {
        const fullUser = await this.usersService.findOne(user.id);
        if (fullUser) {
          await this.auditoriasService.record(
            fullUser,
            fullUser.organization,
            'UPDATE',
            'CITA',
            id,
            `Se actualizó la cita del paciente ${existing?.patient?.firstName} ${existing?.patient?.lastName}`,
          );
        }
      }

      return await this.findOne(id, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      const appointment = await this.findOne(id, user);

      const result = await this.appointmentRepository.update(
        { id, isActive: true },
        { isActive: false },
      );

      if (result.affected && result.affected > 0) {
        const fullUser = await this.usersService.findOne(user.id);
        if (fullUser) {
          await this.auditoriasService.record(
            fullUser,
            fullUser.organization,
            'DELETE',
            'CITA',
            id,
            `Se canceló/eliminó la cita del paciente ${appointment?.patient?.firstName} ${appointment?.patient?.lastName}`,
          );
        }
      }

      return { ...appointment, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
