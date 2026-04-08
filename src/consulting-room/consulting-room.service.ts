import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultingRoomEntity } from './entities/consulting-room.entity';
import { CreateConsultingRoomDto } from './dto/create-consulting-room.dto';
import { UpdateConsultingRoomDto } from './dto/update-consulting-room.dto';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';

@Injectable()
export class ConsultingRoomService {
  constructor(
    @InjectRepository(ConsultingRoomEntity)
    private readonly consultingRoomRepository: Repository<ConsultingRoomEntity>,
    private readonly usersService: UsersService,
  ) { }

  async create(
    createConsultingRoomDto: CreateConsultingRoomDto,
    authUserId: string,
  ) {
    // SEGURIDAD: Extraemos userId del DTO para ignorarlo y usamos el del token (authUserId)
    const { userId: _, ...rest } = createConsultingRoomDto;
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      const consultingRoom = await this.consultingRoomRepository.save({
        ...rest,
        user,
      });

      if (!consultingRoom) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Consulting room not created!',
        });
      }

      return consultingRoom;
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
      const qb = this.consultingRoomRepository
        .createQueryBuilder('consultingRoom')
        .where({ isActive: true })
        .leftJoinAndSelect('consultingRoom.schedules', 'schedules')
        .take(limit)
        .skip(skip);

      if (role !== 'ADMIN') {
        qb.andWhere('consultingRoom.user.id = :userId', { userId });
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
      const qb = this.consultingRoomRepository
        .createQueryBuilder('consultingRoom')
        .where({ id, isActive: true })
        .leftJoinAndSelect('consultingRoom.schedules', 'schedules');

      if (role !== 'ADMIN') {
        qb.andWhere('consultingRoom.user.id = :userId', { userId });
      }

      const consultingRoom = await qb.getOne();

      if (!consultingRoom) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting room not found',
        });
      }

      return consultingRoom;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateConsultingRoomDto: UpdateConsultingRoomDto,
    user: UserPayload,
  ) {
    const { id: userId, role } = user;
    try {
      await this.findOne(id, user);

      const whereClause: any = { id, isActive: true };
      if (role !== 'ADMIN') {
        whereClause.user = { id: userId };
      }

      const result = await this.consultingRoomRepository.update(
        whereClause,
        updateConsultingRoomDto,
      );
      if (result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting room not found',
        });
      }

      return await this.findOne(id, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    const { id: userId, role } = user;
    try {
      const consultingRoom = await this.findOne(id, user);

      const whereClause: any = { id, isActive: true };
      if (role !== 'ADMIN') {
        whereClause.user = { id: userId };
      }

      const result = await this.consultingRoomRepository.update(whereClause, {
        isActive: false,
      });
      if (result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Consulting room not found',
        });
      }

      return { ...consultingRoom, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
