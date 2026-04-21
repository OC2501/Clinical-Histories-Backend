import {
  Controller,
  Get,
  Query,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { AuditoriasService } from './auditorias.service';

import { OrganizationRole } from '../common/enums/roles';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { UserPayload } from '../common/types/users';
import { Auth } from 'src/common/decorators/auth.decorators';
import { RolesAccess } from 'src/auth/decorators/roles.decorator';

@Controller('auditorias')
@Auth()
export class AuditoriasController {
  constructor(private readonly auditoriasService: AuditoriasService) {}

  @Get()
  @RolesAccess(OrganizationRole.OWNER, OrganizationRole.ADMIN)
  async findAll(@Query() paginationDto: PaginationDto, @Request() req: any) {
    const user = req.user as UserPayload;
    const organizationId = user['organization']?.id;
    const userRole = user['organizationRole'];

    // Si es ADMIN, verificar si la organización permite auditoría a los admins
    if (userRole === OrganizationRole.ADMIN) {
      const organization =
        await this.auditoriasService.getOrganization(organizationId);
      if (!organization.allowAdminAudit) {
        throw new ForbiddenException(
          'No tienes permiso para ver los logs de auditoría.',
        );
      }
    }

    return this.auditoriasService.findAllByOrganization(
      paginationDto,
      organizationId,
    );
  }
}
