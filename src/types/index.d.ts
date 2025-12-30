import { Request } from 'express';
import { User, Organization, UserRole } from '@prisma/client';

export interface UserContext {
  id: string;
  name: string;
  role: UserRole;
  organizationId: string | null;
}

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      orgId?: string | null;
      user?: UserContext;
      organization?: Organization | null;
    }
  }
}

export interface JwtPayload {
  userId: string;
  orgId?: string | null;
  role: UserRole;
}

