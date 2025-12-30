import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../core/auth';
import { AppError } from '../core/errors';
import prisma from '../core/db';

export const requireAuth = async (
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

    // Fetch user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        organization: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // For SUPER_ADMIN, orgId can be null
    // For other roles, verify orgId matches
    if (user.role !== 'SUPER_ADMIN') {
      if (!decoded.orgId || user.orgId !== decoded.orgId) {
        throw new AppError('Organization mismatch', 403);
      }
    }

    // Attach user and organization to request
    req.userId = user.id;
    req.orgId = user.orgId || undefined;
    req.user = user;
    req.organization = user.organization || undefined;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else {
      next(new AppError('Invalid or expired token', 401));
    }
  }
};


