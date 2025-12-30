import { Request, Response, NextFunction } from 'express';
import { orgService } from './org.service';

export const orgController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const organization = await orgService.create(req.body, req.orgId);
      res.status(201).json({
        success: true,
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  },

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const organizations = await orgService.getAll(req.orgId);
      res.status(200).json({
        success: true,
        data: organizations,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const organization = await orgService.getById(req.params.id, req.orgId);
      res.status(200).json({
        success: true,
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const organization = await orgService.update(req.params.id, req.body, req.orgId);
      res.status(200).json({
        success: true,
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.orgId) {
        throw new Error('Organization ID not found in request');
      }
      const result = await orgService.delete(req.params.id, req.orgId);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};

