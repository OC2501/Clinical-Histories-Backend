import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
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
  constructor(private readonly alertsService: AlertsService) { }

  // ─── Admin endpoints ───────────────────────────────────────────────────────

  @UseGuards(RoleGuard)
  @RolesAccess(SystemRole.SUPERADMIN, OrganizationRole.ADMIN, OrganizationRole.OWNER)
  @Post()
  create(@Body() dto: CreateAlertDto) {
    return this.alertsService.create(dto);
  }

  @UseGuards(RoleGuard)
  @RolesAccess(SystemRole.SUPERADMIN, OrganizationRole.ADMIN, OrganizationRole.OWNER)
  @Get()
  findAll() {
    return this.alertsService.findAll();
  }

  @UseGuards(RoleGuard)
  @RolesAccess(SystemRole.SUPERADMIN, OrganizationRole.ADMIN, OrganizationRole.OWNER)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.alertsService.remove(id);
  }

  // ─── User endpoints ────────────────────────────────────────────────────────

  @Get('my')
  getMyAlerts(@Request() req: any) {
    return this.alertsService.findActiveForUser(req.user.id);
  }

  @Get('my/count')
  getUnreadCount(@Request() req: any) {
    return this.alertsService.countUnreadForUser(req.user.id);
  }

  @Post(':id/read')
  markAsRead(@Param('id') id: string, @Request() req: any) {
    return this.alertsService.markAsRead(id, req.user.id);
  }

  @Post('read-all')
  markAllAsRead(@Request() req: any) {
    return this.alertsService.markAllAsRead(req.user.id);
  }
}
