import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../core/auth';
import { AppError } from '../core/errors';
import prisma from '../core/db';
import { UserContext } from '../types';

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401);
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    // Fetch user with organization from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        organization: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Check if user is active
    if (user.isActive === false) {
      throw new AppError('Account is deactivated', 403);
    }

    // Check if organization is active (if user belongs to one)
    if (user.organization && !user.organization.isActive) {
      throw new AppError('Organization is deactivated', 403);
    }

    // Validate tenant isolation
    // For SUPER_ADMIN, orgId can be null. For others, it must match the token.
    if (user.role !== 'SUPER_ADMIN') {
      // Non-SUPER_ADMIN users must have an orgId
      if (!user.orgId) {
        throw new AppError('User must belong to an organization', 403);
      }
      // Verify orgId matches the token (tenant isolation)
      // Convert both to strings for comparison (user.orgId is BigInt, decoded.orgId is string)
      if (user.orgId.toString() !== decoded.orgId) {
        throw new AppError('Organization mismatch - tenant isolation violation', 403);
      }
    } else {
      // SUPER_ADMIN can have null orgId, but if token has orgId, it should match
      // Convert both to strings for comparison (user.orgId is BigInt, decoded.orgId is string)
      if (decoded.orgId && user.orgId && user.orgId.toString() !== decoded.orgId) {
        throw new AppError('Organization mismatch', 403);
      }
    }

    // Create user context with required fields
    const userContext: UserContext = {
      id: user.id,
      name: user.name,
      role: user.role,
      organizationId: user.orgId ? user.orgId.toString() : null,
    };

    // Attach user context and organization to request
    req.userId = user.id;
    req.orgId = user.orgId;
    req.user = userContext;
    req.organization = user.organization;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else {
      next(new AppError('Invalid or expired token', 401));
    }
  }
};

