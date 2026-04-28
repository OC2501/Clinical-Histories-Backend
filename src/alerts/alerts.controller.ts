import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RoleGuard } from '../auth/guards/role.guard';
import { RolesAccess } from '../auth/decorators/roles.decorator';
import { OrganizationRole, SystemRole } from '../common/enums/roles';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Alerts')
@UseGuards(AuthGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  // Helper: extrae el organizationId del usuario autenticado
  private getOrgId(req: any): string {
    const orgId = req.user?.organization?.id ?? req.user?.organizationId;
    if (!orgId) throw new ForbiddenException('No tienes una organización asociada');
    return orgId;
  }

  // ─── Admin endpoints ───────────────────────────────────────────────────────

  @UseGuards(RoleGuard)
  @RolesAccess(SystemRole.SUPERADMIN, OrganizationRole.ADMIN, OrganizationRole.OWNER)
  @Post()
  create(@Body() dto: CreateAlertDto, @Request() req: any) {
    return this.alertsService.create(dto, this.getOrgId(req));
  }

  @UseGuards(RoleGuard)
  @RolesAccess(SystemRole.SUPERADMIN, OrganizationRole.ADMIN, OrganizationRole.OWNER)
  @Get()
  findAll(@Request() req: any) {
    return this.alertsService.findAll(this.getOrgId(req));
  }

  @UseGuards(RoleGuard)
  @RolesAccess(SystemRole.SUPERADMIN, OrganizationRole.ADMIN, OrganizationRole.OWNER)
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: any) {
    return this.alertsService.remove(id, this.getOrgId(req));
  }

  // ─── User endpoints ────────────────────────────────────────────────────────

  @Get('my')
  getMyAlerts(@Request() req: any) {
    return this.alertsService.findActiveForUser(req.user.id, this.getOrgId(req));
  }

  @Get('my/count')
  getUnreadCount(@Request() req: any) {
    return this.alertsService.countUnreadForUser(req.user.id, this.getOrgId(req));
  }

  @Post(':id/read')
  markAsRead(@Param('id') id: string, @Request() req: any) {
    return this.alertsService.markAsRead(id, req.user.id);
  }

  @Post('read-all')
  markAllAsRead(@Request() req: any) {
    return this.alertsService.markAllAsRead(req.user.id, this.getOrgId(req));
  }
}
