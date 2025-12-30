import { Request, Response, NextFunction } from 'express';
import { orgService } from './org.service';
import { getOrgConfig, clearOrgConfigCache } from '../../services/orgConfigLoader.service';
import { logActivity } from '../../utils/activityLogger';
import prisma from '../../core/db';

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

  /**
   * Get organization configuration
   * Returns the merged effective configuration for the authenticated user's organization
   */
  async getOrgConfig(req: Request, res: Response, next: NextFunction) {
    try {
      // Ensure user is authenticated
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      // Get organization ID from authenticated user
      const organizationId = req.user.organizationId;

      if (!organizationId) {
        throw new Error('User does not belong to an organization');
      }

      // Load organization configuration (with caching and deep merge)
      const config = await getOrgConfig(organizationId);

      // Log the activity (organization module)
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'organization',
        action: 'VIEW_CONFIG',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Viewed organization configuration',
        metadata: null,
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      // Log config read (config module)
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'READ',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Configuration retrieved',
        metadata: {
          modulesEnabled: Object.keys(config.modules).filter(
            key => config.modules[key as keyof typeof config.modules]?.enabled
          ),
          taxMode: config.pricing.taxMode,
          hasCustomReports: config.reports.allowCustomReports,
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      // Return the effective configuration
      res.status(200).json({
        success: true,
        data: config,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update organization configuration
   * Allows ORG_ADMIN or SUPER_ADMIN to update their organization's configuration
   */
  async updateOrgConfig(req: Request, res: Response, next: NextFunction) {
    try {
      // Ensure user is authenticated
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      // Get organization ID from authenticated user
      const organizationId = req.user.organizationId;

      if (!organizationId) {
        throw new Error('User does not belong to an organization');
      }

      // Only ORG_ADMIN and SUPER_ADMIN can update config
      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        throw new Error('Only organization admins can update configuration');
      }

      const updates = req.body;

      // Get current config before update
      const currentConfig = await getOrgConfig(organizationId);

      // Update organization config in database
      const updatedRecord = await prisma.organizationConfig.update({
        where: {
          organizationId: BigInt(organizationId),
        },
        data: {
          config: updates as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache to force reload with new config
      clearOrgConfigCache(organizationId);

      // Get the new merged config
      const newConfig = await getOrgConfig(organizationId);

      // Detect changes for metadata
      const changes = {
        modulesChanged: JSON.stringify(currentConfig.modules) !== JSON.stringify(newConfig.modules),
        pricingChanged: JSON.stringify(currentConfig.pricing) !== JSON.stringify(newConfig.pricing),
        workflowsChanged: JSON.stringify(currentConfig.workflows) !== JSON.stringify(newConfig.workflows),
        itemFieldsChanged: JSON.stringify(currentConfig.itemFields) !== JSON.stringify(newConfig.itemFields),
      };

      // Log config update (config module)
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Configuration updated',
        metadata: {
          changes,
          updatedFields: Object.keys(updates),
          modulesEnabled: Object.keys(newConfig.modules).filter(
            key => newConfig.modules[key as keyof typeof newConfig.modules]?.enabled
          ),
          taxMode: newConfig.pricing.taxMode,
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      // Return the new effective configuration
      res.status(200).json({
        success: true,
        data: newConfig,
        message: 'Configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

