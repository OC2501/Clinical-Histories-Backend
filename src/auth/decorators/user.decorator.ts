import { SetMetadata } from '@nestjs/common';
import { USER_KEY } from './../../common/constants/keys-roles.constants';
import { SystemRole } from './../../common/enums/roles';

export const UserAccess = () => SetMetadata(USER_KEY, SystemRole.USER);
