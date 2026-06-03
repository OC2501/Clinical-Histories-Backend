import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorEntity } from './entities/doctor.entity';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { UsersService } from 'src/users/users.service';
import { PatientEntity } from 'src/patient/entities/patient.entity';
import { AppointmentEntity } from 'src/appointment/entities/appointment.entity';
import { Status } from 'src/common/enums/status';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

@Injectable()
export class DoctorService {
  constructor(
    @InjectRepository(DoctorEntity)
    public readonly DoctorRepository: Repository<DoctorEntity>,
    private readonly usersService: UsersService,
  ) {}

  async create(createDoctorDto: CreateDoctorDto, authUser: UserPayload) {
    const { userId, ...rest } = createDoctorDto;
    const { id: authUserId, systemRole, organizationRole } = authUser;

    try {
      // Si no es ADMIN / SUPERADMIN / OWNER, forzamos que el perfil sea para el propio usuario
      let targetUserId = userId;
      const isAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isAdmin || !userId) {
        targetUserId = authUserId;
      }

      const user = await this.usersService.findOne(targetUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      // Verificar si ya existe un perfil de doctor para este usuario
      const existingDoctor = await this.DoctorRepository.findOne({
        where: { user: { id: targetUserId }, isActive: true },
      });

      if (existingDoctor) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Doctor profile already exists for this user',
        });
      }

      const doctor = await this.DoctorRepository.save({
        ...rest,
        user: { id: targetUserId },
        organization: { id: authUser['organization']?.id },
      });

      if (!doctor) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Doctor not created!',
        });
      }

      return doctor;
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
      const qb = this.DoctorRepository.createQueryBuilder('doctor')
        .where('doctor.isActive = :isActive', { isActive: true })
        .leftJoinAndSelect('doctor.user', 'user')
        .take(limit)
        .skip(skip);

      // 1. Filtrado por organización (Obligatorio para todos excepto SUPERADMIN)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('doctor.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER;

      if (!isOrgAdmin) {
        qb.andWhere('doctor.user.id = :userId', { userId });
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

  async findOne(id: string, user?: UserPayload) {
    try {
      const qb = this.DoctorRepository.createQueryBuilder('doctor')
        .where({ id, isActive: true })
        .leftJoinAndSelect('doctor.user', 'user')
        .leftJoinAndSelect('doctor.patients', 'patients')
        .leftJoinAndSelect('doctor.appointments', 'appointments')
        .leftJoinAndSelect('doctor.schedules', 'schedules')
        .leftJoinAndSelect('doctor.clinicalHistories', 'clinicalHistories')
        .leftJoinAndSelect('doctor.specialtyTemplates', 'specialtyTemplates');

      // 1. Filtrado por organización
      if (user && user.systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('doctor.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      const isOrgAdmin =
        user?.systemRole === SystemRole.SUPERADMIN ||
        user?.organizationRole === OrganizationRole.ADMIN ||
        user?.organizationRole === OrganizationRole.OWNER;

      if (user && !isOrgAdmin) {
        qb.andWhere('doctor.user.id = :userId', { userId: user.id });
      }

      const doctor = await qb.getOne();

      if (!doctor) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Doctor not found',
        });
      }

      return doctor;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  /**
   * Encuentra el perfil de doctor asociado a un userId.
   * Usar este método en lugar de acceder a DoctorRepository directamente desde otros servicios.
   */
  async findByUserId(userId: string): Promise<DoctorEntity | null> {
    return this.DoctorRepository.findOne({
      where: { user: { id: userId }, isActive: true },
    });
  }

  async getDashboard(user: UserPayload) {
    try {
      const { id: userId, systemRole, organizationRole } = user;
      const organizationId = user['organization']?.id;

      // 1. Get Doctor ID if not admin
      let doctorId: string | null = null;
      const isAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER ||
        organizationRole === OrganizationRole.MEDICAL_DIRECTOR;

      if (!isAdmin) {
        const doctor = await this.DoctorRepository.findOne({
          where: { user: { id: userId }, isActive: true },
          select: ['id'],
        });
        if (!doctor) {
          if (systemRole === 'DOCTOR' || organizationRole === 'DOCTOR') {
            return {
              status: { statusCode: 200, statusMsg: 'OK', error: null },
              data: {
                totalPatients: 0,
                todayAppointments: 0,
                pendingAppointments: 0,
                appointmentsByStatus: {},
              },
            };
          }
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor profile not found',
          });
        }
        doctorId = doctor.id;
      }

      // 2. Count Patients
      const patientQb = this.DoctorRepository.manager
        .createQueryBuilder(PatientEntity, 'patient')
        .leftJoin('patient.doctor', 'doctor')
        .where('patient.isActive = :isActive', { isActive: true });

      if (doctorId) {
        patientQb.andWhere('doctor.id = :doctorId', { doctorId });
      } else if (organizationId && systemRole !== SystemRole.SUPERADMIN) {
        patientQb.andWhere('patient.organization_id = :orgId', {
          orgId: organizationId,
        });
      }
      const totalPatients = await patientQb.getCount();

      // 3. Appointments Stats
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const appointmentQb = this.DoctorRepository.manager
        .createQueryBuilder(AppointmentEntity, 'appointment')
        .leftJoin('appointment.doctor', 'doctor')
        .where('appointment.isActive = :isActive', { isActive: true });

      if (doctorId) {
        appointmentQb.andWhere('doctor.id = :doctorId', { doctorId });
      } else if (organizationId && systemRole !== SystemRole.SUPERADMIN) {
        appointmentQb.andWhere('appointment.organization_id = :orgId', {
          orgId: organizationId,
        });
      }

      // Today's appointments count
      const todayAppointments = await appointmentQb
        .clone()
        .andWhere('appointment.startTime BETWEEN :start AND :end', {
          start: todayStart,
          end: todayEnd,
        })
        .getCount();

      // Pending appointments count
      const pendingAppointments = await appointmentQb
        .clone()
        .andWhere('appointment.status = :status', { status: Status.SCHEDULED })
        .getCount();

      // Appointments by status
      const statusStats = await appointmentQb
        .clone()
        .select('appointment.status', 'status')
        .addSelect('COUNT(appointment.id)', 'count')
        .groupBy('appointment.status')
        .getRawMany();

      const appointmentsByStatus = statusStats.reduce((acc, curr) => {
        acc[curr.status] = parseInt(curr.count, 10);
        return acc;
      }, {});

      return {
        status: {
          statusCode: 200,
          statusMsg: 'OK',
          error: null,
        },
        data: {
          totalPatients,
          todayAppointments,
          pendingAppointments,
          appointmentsByStatus,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateDoctorDto: UpdateDoctorDto,
    user: UserPayload,
  ) {
    try {
      // Verificar propiedad
      await this.findOne(id, user);

      const result = await this.DoctorRepository.update(
        { id, isActive: true },
        updateDoctorDto,
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Doctor not found',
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
      const doctor = await this.findOne(id, user);

      const result = await this.DoctorRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Doctor not found',
        });
      }

      return { ...doctor, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
