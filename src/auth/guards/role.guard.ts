import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import {
  ADMIN_KEY,
  PUBLIC_KEY,
  ROLES_KEY,
} from './../../common/constants/keys-roles.constants';
import { SystemRole } from './../../common/enums/roles';
import { ManagerError } from './../../common/errors/manager.error';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const isAdmin = this.reflector.get<string>(ADMIN_KEY, context.getHandler());
    const isPublic = this.reflector.get<boolean>(
      PUBLIC_KEY,
      context.getHandler(),
    );
    const isRoles = this.reflector.get<Array<keyof typeof SystemRole>>(
      ROLES_KEY,
      context.getHandler(),
    );
    const UNAUTHORIZED_ERROR = new ManagerError({
      type: 'UNAUTHORIZED',
      message: 'Unauthorized!',
    });

    const user = request['user'];

    if (isPublic) return true;

    if (!user) {
      throw UNAUTHORIZED_ERROR;
    }

    try {
      if (isRoles === undefined) {
        if (
          !isAdmin ||
          user.systemRole === isAdmin ||
          user.organizationRole === isAdmin
        ) {
          return true;
        }
        throw UNAUTHORIZED_ERROR;
      }

      if (user.systemRole === SystemRole.SUPERADMIN) {
        return true;
      }

      const isAuthSystem = isRoles.includes(user.systemRole);
      const isAuthOrg =
        user.organizationRole && isRoles.includes(user.organizationRole);

      if (!isAuthSystem && !isAuthOrg) {
        throw UNAUTHORIZED_ERROR;
      }

      return true;
    } catch (error) {
      ManagerError.createSignatureError(error.message);
      return false;
    }
  }
}
