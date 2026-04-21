import { UserEntity } from '../../../users/entities/user.entity';

export type OmitPassword = Omit<UserEntity, 'password'>;

export interface UserPayload {
  id: string;
  systemRole: string;
  [key: string]: any;
}
