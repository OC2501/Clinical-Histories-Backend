import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScheduleEntity } from './entities/schedule.entity';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { ConsultingRoomService } from 'src/consulting-room/consulting-room.service';
import { DoctorService } from 'src/doctor/doctor.service';
import { DoctorEntity } from 'src/doctor/entities/doctor.entity';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(ScheduleEntity)
    private readonly ScheduleRepository: Repository<ScheduleEntity>,
    private readonly doctorService: DoctorService,
    private readonly consultingRoomService: ConsultingRoomService,
    private readonly usersService: UsersService,
  ) {}

  async create(createScheduleDto: CreateScheduleDto, authUser: UserPayload) {
    const { doctorId, consultingRoomId, ...rest } = createScheduleDto;
    const { id: authUserId, systemRole, organizationRole } = authUser;

    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      let doctor: DoctorEntity | undefined;

      const isAdministrative =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER ||
        organizationRole === OrganizationRole.SECRETARY ||
        organizationRole === OrganizationRole.MEDICAL_DIRECTOR;

      if (isAdministrative && doctorId) {
        // Si es admin/secre, buscamos al doctor por el ID proporcionado
        doctor = await this.doctorService.findOne(doctorId, authUser);
      } else {
        // Comportamiento por defecto: usar el perfil del usuario logueado
        doctor = user.doctorProfile;
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor profile not found for this user!',
          });
        }
      }

      const consultingRoom = await this.consultingRoomService.findOne(
        consultingRoomId,
        authUser,
      );

      const schedule = await this.ScheduleRepository.save({
        ...rest,
        doctor,
        consultingRoom,
      });

      if (!schedule) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Schedule not created!',
        });
      }

      return schedule;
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
      const qb = this.ScheduleRepository.createQueryBuilder('schedule')
        .where({ isActive: true })
        .leftJoinAndSelect('schedule.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_ref')
        .leftJoinAndSelect('schedule.consultingRoom', 'consultingRoom')
        .take(limit)
        .skip(skip);

      // 1. Filtrado por organización
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('doctor.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER ||
        organizationRole === OrganizationRole.SECRETARY ||
        organizationRole === OrganizationRole.MEDICAL_DIRECTOR;

      if (!isOrgAdmin) {
        qb.andWhere('user_ref.id = :userId', { userId });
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
      const qb = this.ScheduleRepository.createQueryBuilder('schedule')
        .where({ id, isActive: true })
        .leftJoinAndSelect('schedule.doctor', 'doctor')
        .leftJoin('doctor.user', 'user_ref')
        .leftJoinAndSelect('schedule.consultingRoom', 'consultingRoom');

      // 1. Filtrado por organización
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('doctor.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // 2. Visibilidad para NO admins
      const isOrgAdmin =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.ADMIN ||
        organizationRole === OrganizationRole.OWNER ||
        organizationRole === OrganizationRole.SECRETARY ||
        organizationRole === OrganizationRole.MEDICAL_DIRECTOR;

      if (!isOrgAdmin) {
        qb.andWhere('user_ref.id = :userId', { userId });
      }

      const schedule = await qb.getOne();

      if (!schedule) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Schedule not found',
        });
      }

      return schedule;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateScheduleDto: UpdateScheduleDto,
    user: UserPayload,
  ) {
    try {
      await this.findOne(id, user);

      const result = await this.ScheduleRepository.update(
        { id, isActive: true },
        updateScheduleDto,
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Schedule not found',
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
      await this.findOne(id, user);

      const result = await this.ScheduleRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Schedule not found',
        });
      }

      return { success: true };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
