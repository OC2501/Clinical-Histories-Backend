import { SetMetadata } from '@nestjs/common';
import { ADMIN_KEY } from './../../common/constants/keys-roles.constants';
import { SystemRole } from './../../common/enums/roles';

export const AdminAccess = () => SetMetadata(ADMIN_KEY, SystemRole.SUPERADMIN);
