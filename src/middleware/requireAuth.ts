import { Request, Response, NextFunction } from 'express';
import { AppError } from '../core/errors';
import { UserContext } from '../types';

/**
 * Middleware to ensure user is authenticated.
 * This should be used after authMiddleware has already set req.user.
 * If req.user is not set, it means authMiddleware was not called or authentication failed.
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  // Validate user context has required fields
  if (!req.user.id || !req.user.name || !req.user.role) {
    throw new AppError('Invalid user context', 401);
  }

  next();
};


