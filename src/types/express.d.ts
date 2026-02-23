import type { UserRole } from '../common/enums/roles';

declare global {
  namespace Express {
    interface UserPayload {
      id: string;
      role: UserRole;
      [key: string]: any;
    }

    interface Request {
      user?: UserPayload;
    }
  }
}

export {};
