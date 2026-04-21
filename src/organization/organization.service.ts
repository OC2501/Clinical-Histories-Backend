import { Injectable } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationEntity } from './entities/organization.entity';
import { UserPayload } from 'src/common/types/users';
import { ManagerError } from 'src/common/errors/manager.error';
import {
  OrganizationPlanType,
  OrganizationRole,
  SystemRole,
} from 'src/common/enums/roles';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(OrganizationEntity)
    private readonly organizationRepository: Repository<OrganizationEntity>,
  ) {}

  create(createOrganizationDto: CreateOrganizationDto) {
    return 'This action adds a new organization';
  }

  findAll() {
    return `This action returns all organization`;
  }

  async findOne(id: string, user: UserPayload) {
    const { systemRole, organization } = user;
    try {
      // Aislamiento: El usuario solo puede ver su propia organización (a menos que sea SUPERADMIN)
      if (systemRole !== SystemRole.SUPERADMIN && organization?.id !== id) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'You do not have access to this organization',
        });
      }

      const org = await this.organizationRepository.findOne({
        where: { id, isActive: true },
      });

      if (!org) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Organization not found',
        });
      }

      return org;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updateOrganizationDto: UpdateOrganizationDto,
    user: UserPayload,
  ) {
    const { systemRole, organizationRole, organization } = user;
    try {
      // 1. Verificar acceso a la organización
      if (systemRole !== SystemRole.SUPERADMIN && organization?.id !== id) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'You do not have access to this organization',
        });
      }

      // 2. Verificar permisos de edición (OWNER, ADMIN o DOCTOR Independiente)
      const isIndependentDoctor =
        organizationRole === OrganizationRole.DOCTOR &&
        organization?.planType === OrganizationPlanType.INDEPENDENT;
      const canManage =
        systemRole === SystemRole.SUPERADMIN ||
        organizationRole === OrganizationRole.OWNER ||
        organizationRole === OrganizationRole.ADMIN ||
        isIndependentDoctor;

      if (!canManage) {
        throw new ManagerError({
          type: 'FORBIDDEN',
          message: 'You do not have permission to update this organization',
        });
      }

      const org = await this.findOne(id, user);

      const updateResult = await this.organizationRepository.update(
        id,
        updateOrganizationDto,
      );

      if (updateResult.affected && updateResult.affected === 0) {
        throw new ManagerError({
          type: 'INTERNAL_SERVER_ERROR',
          message: 'Could not update organization',
        });
      }

      return { ...org, ...updateOrganizationDto };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  remove(id: number) {
    return `This action removes a #${id} organization`;
  }
}
