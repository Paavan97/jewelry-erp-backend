import { Request, Response, NextFunction } from 'express';
import { activityLogsService, ActivityLogFilters } from './activity-logs.service';

export const activityLogsController = {
  async getAllLogs(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new Error('User context not found');
      }

      // Extract query parameters
      const filters: ActivityLogFilters = {
        userId: req.query.userId as string | undefined,
        module: req.query.module as string | undefined,
        action: req.query.action as string | undefined,
        role: req.query.role as string | undefined,
        entityType: req.query.entityType as string | undefined,
        search: req.query.search as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };

      // Remove undefined values
      Object.keys(filters).forEach((key) => {
        if (filters[key as keyof ActivityLogFilters] === undefined) {
          delete filters[key as keyof ActivityLogFilters];
        }
      });

      const logs = await activityLogsService.getAllLogs(
        req.user.role,
        req.user.organizationId,
        filters
      );

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
      });
    } catch (error) {
      next(error);
    }
  },
};


