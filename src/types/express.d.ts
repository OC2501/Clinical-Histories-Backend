import type { SystemRole } from '../common/enums/roles';

declare global {
  namespace Express {
    interface UserPayload {
      id: string;
      systemRole: SystemRole;
      [key: string]: any;
    }

    interface Request {
      user?: UserPayload;
    }
  }
}

export {};
