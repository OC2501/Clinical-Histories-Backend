import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditoriaEntity } from './entities/auditoria.entity';
import { UserEntity } from '../users/entities/user.entity';
import { OrganizationEntity } from '../organization/entities/organization.entity';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { ManagerError } from '../common/errors/manager.error';

@Injectable()
export class AuditoriasService {
  constructor(
    @InjectRepository(AuditoriaEntity)
    private readonly auditoriaRepository: Repository<AuditoriaEntity>,
    @InjectRepository(OrganizationEntity)
    private readonly organizationRepository: Repository<OrganizationEntity>,
  ) {}

  async getOrganization(id: string) {
    const organization = await this.organizationRepository.findOne({
      where: { id },
    });
    if (!organization) {
      throw new ManagerError({
        type: 'NOT_FOUND',
        message: 'Organización no encontrada',
      });
    }
    return organization;
  }

  /**
   * Registra una nueva entrada de auditoría
   */
  async record(
    usuario: UserEntity | { id: string },
    organizacion: OrganizationEntity | { id: string },
    accion: string,
    entidad: string,
    entidadId: string | null,
    descripcion: string,
    ip?: string,
  ) {
    try {
      const log = this.auditoriaRepository.create({
        usuario,
        organizacion,
        accion,
        entidad,
        entidadId,
        descripcion,
        ip,
      });
      return await this.auditoriaRepository.save(log);
    } catch (error) {
      // Fallar silenciosamente o loguear en consola para no interrumpir el flujo principal
      console.error('Error al grabar auditoría:', error);
    }
  }

  /**
   * Obtiene los logs de auditoría de una organización
   */
  async findAllByOrganization(
    paginationDto: PaginationDto,
    organizationId: string,
  ) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;

    try {
      const [data, total] = await this.auditoriaRepository.findAndCount({
        where: { organizacion: { id: organizationId } },
        relations: ['usuario'],
        order: { createdAt: 'DESC' },
        take: limit,
        skip: skip,
      });

      return {
        data,
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      };
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }
}
