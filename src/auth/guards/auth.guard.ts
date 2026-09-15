import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  HttpException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { OmitPassword } from '../../common/types/users';
import { UsersService } from '../../users/users.service';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { ConfigurationEntity } from 'src/configuration/entities/configuration.entity';

import { UserEntity } from '../../users/entities/user.entity';

const UNAUTHORIZED_ERROR = new UnauthorizedException('Unauthorized!');

@Injectable()
export class AuthGuard implements CanActivate {
  private static maintenanceCache: { active: boolean; expires: number } | null = null;

  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.get<boolean>(
      'PUBLIC',
      context.getHandler(),
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw UNAUTHORIZED_ERROR;
    }

    try {
      const payload = await this.verifyToken(token);

      if (payload.systemRole !== 'SUPERADMIN') {
        const isMaintenanceActive = await this.checkMaintenanceMode();
        if (isMaintenanceActive) {
          throw new HttpException('El sistema está en mantenimiento. Solo el Superadmin tiene acceso.', 503);
        }
      }

      await this.getUser(payload.id);

      request['user'] = payload;
      return true;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new UnauthorizedException('Unauthorized!');
    }
  }

  private async checkMaintenanceMode(): Promise<boolean> {
    const now = Date.now();
    if (AuthGuard.maintenanceCache && AuthGuard.maintenanceCache.expires > now) {
      return AuthGuard.maintenanceCache.active;
    }

    try {
      const config = await this.dataSource.getRepository(ConfigurationEntity).findOne({
        where: { clave: 'maintenance_mode', isActive: true },
        select: ['id', 'clave', 'valor'],
      });

      const active = Boolean(config && config.valor && config.valor.active === true);
      AuthGuard.maintenanceCache = {
        active,
        expires: now + 30000, // 30 segundos de caché
      };
      return active;
    } catch {
      return false;
    }
  }

  private async verifyToken(token: string): Promise<OmitPassword> {
    // El secret es tomado del JwtModule.registerAsync (ConfigService)
    const payload = await this.jwtService.verifyAsync<OmitPassword>(token);
    if (!payload.id) {
      throw new UnauthorizedException('Invalid token!');
    }
    return payload;
  }

  private async getUser(userId: string) {
    const user = await this.dataSource.getRepository(UserEntity).findOne({
      where: { id: userId, isActive: true },
      select: ['id', 'isActive'],
    });
    if (!user) {
      throw UNAUTHORIZED_ERROR;
    }
    return user;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
