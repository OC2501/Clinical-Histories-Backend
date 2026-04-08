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

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(ScheduleEntity)
    private readonly ScheduleRepository: Repository<ScheduleEntity>,
    private readonly doctorService: DoctorService,
    private readonly consultingRoomService: ConsultingRoomService,
    private readonly usersService: UsersService,
  ) { }

  async create(createScheduleDto: CreateScheduleDto, authUserId: string) {
    // SEGURIDAD: Ignoramos el doctorId del DTO
    const { doctorId: _, consultingRoomId, ...rest } = createScheduleDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      // Obtenemos el perfil de doctor del usuario autenticado
      const doctor = user.doctorProfile;

      if (!doctor) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Doctor profile not found for this user!',
        });
      }

      // Validamos que el consultorio exista Y pertenezca al usuario (authUserId)
      const userPayload: UserPayload = { id: authUserId, role: user.role };
      const consultingRoom = await this.consultingRoomService.findOne(
        consultingRoomId,
        userPayload,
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
    const { id: userId, role } = user;

    try {
      const qb = this.ScheduleRepository.createQueryBuilder('schedule')
        .where({ isActive: true })
        .leftJoinAndSelect('schedule.doctor', 'doctor')
        .leftJoin('doctor.user', 'user') // Unimos con usuario para filtrar
        .leftJoinAndSelect('schedule.consultingRoom', 'consultingRoom')
        .take(limit)
        .skip(skip);

      if (role !== 'ADMIN') {
        qb.andWhere('user.id = :userId', { userId });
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
      const qb = this.ScheduleRepository.createQueryBuilder('schedule')
        .where({ id, isActive: true })
        .leftJoinAndSelect('schedule.doctor', 'doctor')
        .leftJoin('doctor.user', 'user')
        .leftJoinAndSelect('schedule.consultingRoom', 'consultingRoom');

      if (role !== 'ADMIN') {
        qb.andWhere('user.id = :userId', { userId });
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
      // Verificar propiedad antes de actualizar
      await this.findOne(id, user);

      const result = await this.ScheduleRepository.update(
        { id, isActive: true },
        updateScheduleDto,
      );
      if (result.affected === 0) {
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
      // Verificar propiedad antes de eliminar
      await this.findOne(id, user);

      const result = await this.ScheduleRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected === 0) {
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
