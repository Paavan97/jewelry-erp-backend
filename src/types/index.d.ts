import { Request } from 'express';
import { User, Organization, UserRole } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      orgId?: string;
      user?: User;
      organization?: Organization;
    }
  }
}

export interface JwtPayload {
  userId: string;
  orgId?: string;
  role: UserRole;
}

