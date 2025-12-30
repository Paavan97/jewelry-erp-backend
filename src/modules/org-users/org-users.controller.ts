import { Request, Response, NextFunction } from 'express';
import { orgUsersService } from './org-users.service';

export const orgUsersController = {
  async getAllUsers(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const users = await orgUsersService.getAllUsers(req.orgId);
      res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  },

  async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const user = await orgUsersService.createUser(req.body, req.orgId);
      res.status(201).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },
};


