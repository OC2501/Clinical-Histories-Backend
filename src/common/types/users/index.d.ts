import { UserEntity } from '../../../users/entities/user.entity';

export type OmitPassword = Omit<UserEntity, 'password'>;

export interface UserPayload {
  id: string;
  role: string;
  [key: string]: any;
}
