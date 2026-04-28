import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertEntity } from './entities/alert.entity';
import { AlertReadEntity } from './entities/alert-read.entity';
import { CreateAlertDto } from './dto/create-alert.dto';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(AlertEntity)
    private readonly alertRepo: Repository<AlertEntity>,

    @InjectRepository(AlertReadEntity)
    private readonly alertReadRepo: Repository<AlertReadEntity>,
  ) {}

  async create(dto: CreateAlertDto, organizationId: string): Promise<AlertEntity> {
    const alert = this.alertRepo.create({
      title: dto.title,
      message: dto.message,
      type: dto.type,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      organizationId,
    });
    return this.alertRepo.save(alert);
  }

  async findAll(organizationId: string): Promise<AlertEntity[]> {
    return this.alertRepo.find({
      where: { organizationId },
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveForUser(userId: string, organizationId: string): Promise<AlertEntity[]> {
    const now = new Date();

    const readAlerts = await this.alertReadRepo.find({
      where: { userId },
      select: ['alertId'],
    });
    const readIds = readAlerts.map((r) => r.alertId);

    const query = this.alertRepo
      .createQueryBuilder('alert')
      .where('alert.isActive = :isActive', { isActive: true })
      .andWhere('alert.organizationId = :organizationId', { organizationId })
      .andWhere('(alert.expiresAt IS NULL OR alert.expiresAt > :now)', { now });

    if (readIds.length > 0) {
      query.andWhere('alert.id NOT IN (:...readIds)', { readIds });
    }

    return query.orderBy('alert.createdAt', 'DESC').getMany();
  }

  async countUnreadForUser(userId: string, organizationId: string): Promise<number> {
    const alerts = await this.findActiveForUser(userId, organizationId);
    return alerts.length;
  }

  async markAsRead(alertId: string, userId: string): Promise<void> {
    const alert = await this.alertRepo.findOne({ where: { id: alertId } });
    if (!alert) {
      throw new NotFoundException('Alerta no encontrada');
    }

    const existing = await this.alertReadRepo.findOne({
      where: { alertId, userId },
    });
    if (existing) return;

    const read = this.alertReadRepo.create({ alertId, userId });
    await this.alertReadRepo.save(read);
  }

  async markAllAsRead(userId: string, organizationId: string): Promise<void> {
    const unread = await this.findActiveForUser(userId, organizationId);
    const reads = unread.map((alert) =>
      this.alertReadRepo.create({ alertId: alert.id, userId }),
    );
    await this.alertReadRepo.save(reads);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const alert = await this.alertRepo.findOne({ where: { id, organizationId } });
    if (!alert) {
      throw new NotFoundException('Alerta no encontrada');
    }
    await this.alertRepo.remove(alert);
  }
}
