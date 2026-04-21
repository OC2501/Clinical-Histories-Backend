import { SetMetadata } from '@nestjs/common';
import { ROLES_KEY } from './../../common/constants/keys-roles.constants';
import { SystemRole, OrganizationRole } from './../../common/enums/roles';

export const RolesAccess = (
  ...roles: Array<keyof typeof SystemRole | keyof typeof OrganizationRole>
) => SetMetadata(ROLES_KEY, roles);
