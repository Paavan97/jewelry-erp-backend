import { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service';
import { logActivity } from '../../utils/activityLogger';

export const adminController = {
  async getAllOrganizations(req: Request, res: Response, next: NextFunction) {
    try {
      const organizations = await adminService.getAllOrganizations();
      res.status(200).json({
        success: true,
        data: organizations,
      });
    } catch (error) {
      next(error);
    }
  },

  async createOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await adminService.createOrganization(req.body);

      // Log organization creation
      if (req.user) {
        await logActivity({
          organizationId: result.organization.id.toString(),
          userId: req.user.id,
          userName: req.user.name,
          userRole: req.user.role,
          module: 'organization',
          action: 'CREATE',
          entityType: 'ORGANIZATION',
          entityId: result.organization.id.toString(),
          description: `Organization created: ${result.organization.name}`,
          metadata: {
            organizationName: result.organization.name,
            businessType: result.organization.businessType,
            industry: result.organization.industry,
          },
          ip: req.ip || req.socket.remoteAddress || null,
          userAgent: req.headers['user-agent'] || null,
        });

        // Log config initialization (organization module)
        await logActivity({
          organizationId: result.organization.id.toString(),
          userId: req.user.id,
          userName: req.user.name,
          userRole: req.user.role,
          module: 'organization',
          action: 'CONFIG_INITIALIZED',
          entityType: 'ORGANIZATION_CONFIG',
          entityId: result.organization.id.toString(),
          description: `Organization configuration initialized with ${result.organization.businessType} defaults`,
          metadata: {
            businessType: result.organization.businessType,
            configSource: 'default',
          },
          ip: req.ip || req.socket.remoteAddress || null,
          userAgent: req.headers['user-agent'] || null,
        });

        // Log config creation (config module)
        await logActivity({
          organizationId: result.organization.id.toString(),
          userId: req.user.id,
          userName: req.user.name,
          userRole: req.user.role,
          module: 'config',
          action: 'CREATE',
          entityType: 'ORGANIZATION_CONFIG',
          entityId: result.organization.id.toString(),
          description: 'Configuration created with default settings',
          metadata: {
            businessType: result.organization.businessType,
            modules: {
              sales: true,
              purchase: true,
              stock: true,
              manufacturing: result.organization.businessType === 'MANUFACTURER',
              accounting: true,
            },
            configSource: 'default',
          },
          ip: req.ip || req.socket.remoteAddress || null,
          userAgent: req.headers['user-agent'] || null,
        });
      }

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async getAllUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const users = await adminService.getAllUsers();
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
      const user = await adminService.createUser(req.body);
      
      // Log user creation
      if (req.user) {
        await logActivity({
          organizationId: req.user.organizationId || null,
          userId: req.user.id,
          userName: req.user.name,
          userRole: req.user.role,
          module: 'user',
          action: 'CREATE',
          entityType: 'USER',
          entityId: user.id,
          description: 'User created',
          metadata: user, // Service already excludes passwordHash
          ip: req.ip || req.socket.remoteAddress || null,
          userAgent: req.headers['user-agent'] || null,
        });
      }
      
      res.status(201).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const organization = await adminService.updateOrganization(req.params.id, req.body);
      
      // Log organization update
      if (req.user) {
        await logActivity({
          organizationId: req.user.organizationId || null,
          userId: req.user.id,
          userName: req.user.name,
          userRole: req.user.role,
          module: 'organization',
          action: 'UPDATE',
          entityType: 'ORGANIZATION',
          entityId: organization.id,
          description: `Organization updated: ${organization.name}`,
          metadata: { updatedFields: Object.keys(req.body) },
          ip: req.ip || req.socket.remoteAddress || null,
          userAgent: req.headers['user-agent'] || null,
        });
      }
      
      res.status(200).json({
        success: true,
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleOrganizationStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const isActive = req.body.isActive === true || req.body.isActive === 'true';
      const organization = await adminService.toggleOrganizationStatus(req.params.id, isActive);
      res.status(200).json({
        success: true,
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateUser(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await adminService.updateUser(req.params.id, req.body);
      
      // Log user update
      if (req.user) {
        await logActivity({
          organizationId: req.user.organizationId || null,
          userId: req.user.id,
          userName: req.user.name,
          userRole: req.user.role,
          module: 'user',
          action: 'UPDATE',
          entityType: 'USER',
          entityId: user.id,
          description: `User updated: ${user.name}`,
          metadata: { updatedFields: Object.keys(req.body) },
          ip: req.ip || req.socket.remoteAddress || null,
          userAgent: req.headers['user-agent'] || null,
        });
      }
      
      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const isActive = req.body.isActive === true || req.body.isActive === 'true';
      const user = await adminService.toggleUserStatus(req.params.id, isActive);
      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  async resetUserPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await adminService.resetUserPassword(req.params.id, req.body);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};


