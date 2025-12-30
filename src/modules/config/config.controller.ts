import { Request, Response, NextFunction } from 'express';
import { getOrgConfig, clearOrgConfigCache, deepMerge } from '../../services/orgConfigLoader.service';
import { logActivity } from '../../utils/activityLogger';
import prisma from '../../core/db';

/**
 * Converts a UUID string or numeric value to BigInt
 * UUIDs are hashed to a numeric value, numbers are converted directly
 */
function convertToBigInt(value: string | number | bigint | null | undefined): bigint | null {
  if (!value) return null;
  
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') return BigInt(value);
  
  // If it's a string, check if it's a UUID (contains hyphens) or a numeric string
  if (typeof value === 'string') {
    // Check if it's a UUID format (contains hyphens)
    if (value.includes('-')) {
      // UUID: Create a simple hash by taking numeric parts and converting to BigInt
      // Remove hyphens and take first 15 digits (safe for BigInt)
      const numericPart = value.replace(/-/g, '').replace(/[^0-9]/g, '').substring(0, 15);
      if (numericPart) {
        return BigInt(numericPart || '0');
      }
      // If no numeric part, use a hash of the string
      let hash = 0;
      for (let i = 0; i < value.length; i++) {
        const char = value.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      return BigInt(Math.abs(hash));
    }
    // Numeric string
    try {
      return BigInt(value);
    } catch {
      return null;
    }
  }
  
  return null;
}

export const configController = {
  /**
   * Get General Configuration
   */
  async getGeneralConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      const organizationId = req.user.organizationId;
      const fullConfig = await getOrgConfig(organizationId);

      // Extract general config section
      const generalConfig = {
        organizationName: fullConfig.organizationName || '',
        supportEmail: fullConfig.supportEmail || '',
        phone: fullConfig.phone || '',
        address: fullConfig.address || '',
        country: fullConfig.country || '',
        timezone: fullConfig.timezone || '',
        currency: fullConfig.currency || '',
      };

      res.status(200).json({
        success: true,
        data: generalConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update General Configuration
   */
  async updateGeneralConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          success: false,
          error: 'Only organization administrators can update configuration',
        });
      }

      const organizationId = req.user.organizationId;
      const currentConfig = await getOrgConfig(organizationId);
      const updates = req.body;

      // Merge updates into current config
      const newConfig = deepMerge(currentConfig, updates);

      // Update in database
      const orgIdBigInt = convertToBigInt(organizationId);
      if (!orgIdBigInt) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID',
        });
      }

      await prisma.organizationConfig.update({
        where: { organizationId: orgIdBigInt },
        data: {
          config: newConfig as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache
      clearOrgConfigCache(organizationId);

      // Get updated config
      const updatedConfig = await getOrgConfig(organizationId);

      // Extract general config section
      const generalConfig = {
        organizationName: updatedConfig.organizationName || '',
        supportEmail: updatedConfig.supportEmail || '',
        phone: updatedConfig.phone || '',
        address: updatedConfig.address || '',
        country: updatedConfig.country || '',
        timezone: updatedConfig.timezone || '',
        currency: updatedConfig.currency || '',
      };

      // Log activity
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'General configuration updated',
        metadata: {
          updatedFields: Object.keys(updates),
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      res.status(200).json({
        success: true,
        data: generalConfig,
        message: 'General configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get Tax Configuration
   */
  async getTaxConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      const organizationId = req.user.organizationId;
      const fullConfig = await getOrgConfig(organizationId);

      // Extract tax config section
      const taxConfig = {
        taxEnabled: fullConfig.tax?.enabled ?? false,
        defaultTaxPercent: fullConfig.tax?.defaultTaxPercent ?? 0,
        taxNumber: fullConfig.tax?.taxNumber || '',
        taxType: fullConfig.pricing?.taxMode || 'exclude',
      };

      res.status(200).json({
        success: true,
        data: taxConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update Tax Configuration
   */
  async updateTaxConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          success: false,
          error: 'Only organization administrators can update configuration',
        });
      }

      const organizationId = req.user.organizationId;
      const currentConfig = await getOrgConfig(organizationId);
      const updates = req.body;

      // Map tax config updates to full config structure
      const configUpdates: any = {};
      if (updates.taxEnabled !== undefined) {
        configUpdates.tax = { ...(currentConfig.tax || {}), enabled: updates.taxEnabled };
      }
      if (updates.defaultTaxPercent !== undefined) {
        configUpdates.tax = { ...(configUpdates.tax || currentConfig.tax || {}), defaultTaxPercent: updates.defaultTaxPercent };
      }
      if (updates.taxNumber !== undefined) {
        configUpdates.tax = { ...(configUpdates.tax || currentConfig.tax || {}), taxNumber: updates.taxNumber };
      }
      if (updates.taxType !== undefined) {
        configUpdates.pricing = { ...(currentConfig.pricing || {}), taxMode: updates.taxType };
      }

      // Merge updates
      const newConfig = deepMerge(currentConfig, configUpdates);

      // Update in database
      const orgIdBigInt = convertToBigInt(organizationId);
      if (!orgIdBigInt) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID',
        });
      }

      await prisma.organizationConfig.update({
        where: { organizationId: orgIdBigInt },
        data: {
          config: newConfig as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache
      clearOrgConfigCache(organizationId);

      // Get updated config
      const updatedConfig = await getOrgConfig(organizationId);

      // Extract tax config section
      const taxConfig = {
        taxEnabled: updatedConfig.tax?.enabled ?? false,
        defaultTaxPercent: updatedConfig.tax?.defaultTaxPercent ?? 0,
        taxNumber: updatedConfig.tax?.taxNumber || '',
        taxType: updatedConfig.pricing?.taxMode || 'exclude',
      };

      // Log activity
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Tax configuration updated',
        metadata: {
          updatedFields: Object.keys(updates),
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      res.status(200).json({
        success: true,
        data: taxConfig,
        message: 'Tax configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get Invoice Configuration
   */
  async getInvoiceConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      const organizationId = req.user.organizationId;
      const fullConfig = await getOrgConfig(organizationId);

      // Extract invoice config section
      const invoiceConfig = {
        invoiceTitle: fullConfig.invoice?.title || '',
        footerNote: fullConfig.invoice?.footerNote || '',
        terms: fullConfig.invoice?.terms || '',
        showLogo: fullConfig.invoice?.showLogo ?? true,
        defaultDueDays: fullConfig.invoice?.defaultDueDays ?? 30,
      };

      res.status(200).json({
        success: true,
        data: invoiceConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update Invoice Configuration
   */
  async updateInvoiceConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          success: false,
          error: 'Only organization administrators can update configuration',
        });
      }

      const organizationId = req.user.organizationId;
      const currentConfig = await getOrgConfig(organizationId);
      const updates = req.body;

      // Map invoice config updates to full config structure
      const configUpdates: any = {
        invoice: {
          ...(currentConfig.invoice || {}),
          ...updates,
        },
      };

      // Merge updates
      const newConfig = deepMerge(currentConfig, configUpdates);

      // Update in database
      const orgIdBigInt = convertToBigInt(organizationId);
      if (!orgIdBigInt) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID',
        });
      }

      await prisma.organizationConfig.update({
        where: { organizationId: orgIdBigInt },
        data: {
          config: newConfig as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache
      clearOrgConfigCache(organizationId);

      // Get updated config
      const updatedConfig = await getOrgConfig(organizationId);

      // Extract invoice config section
      const invoiceConfig = {
        invoiceTitle: updatedConfig.invoice?.title || '',
        footerNote: updatedConfig.invoice?.footerNote || '',
        terms: updatedConfig.invoice?.terms || '',
        showLogo: updatedConfig.invoice?.showLogo ?? true,
        defaultDueDays: updatedConfig.invoice?.defaultDueDays ?? 30,
      };

      // Log activity
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Invoice configuration updated',
        metadata: {
          updatedFields: Object.keys(updates),
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      res.status(200).json({
        success: true,
        data: invoiceConfig,
        message: 'Invoice configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get Numbering Configuration
   */
  async getNumberingConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      const organizationId = req.user.organizationId;
      const fullConfig = await getOrgConfig(organizationId);

      // Extract numbering config section
      const numberingConfig = {
        invoicePrefix: fullConfig.numbering?.invoicePrefix || 'INV',
        startFrom: fullConfig.numbering?.startFrom ?? 10001,
        customerPrefix: fullConfig.numbering?.customerPrefix || 'CUST',
      };

      res.status(200).json({
        success: true,
        data: numberingConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update Numbering Configuration
   */
  async updateNumberingConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          success: false,
          error: 'Only organization administrators can update configuration',
        });
      }

      const organizationId = req.user.organizationId;
      const currentConfig = await getOrgConfig(organizationId);
      const updates = req.body;

      // Map numbering config updates to full config structure
      const configUpdates: any = {
        numbering: {
          ...(currentConfig.numbering || {}),
          ...updates,
        },
      };

      // Merge updates
      const newConfig = deepMerge(currentConfig, configUpdates);

      // Update in database
      const orgIdBigInt = convertToBigInt(organizationId);
      if (!orgIdBigInt) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID',
        });
      }

      await prisma.organizationConfig.update({
        where: { organizationId: orgIdBigInt },
        data: {
          config: newConfig as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache
      clearOrgConfigCache(organizationId);

      // Get updated config
      const updatedConfig = await getOrgConfig(organizationId);

      // Extract numbering config section
      const numberingConfig = {
        invoicePrefix: updatedConfig.numbering?.invoicePrefix || 'INV',
        startFrom: updatedConfig.numbering?.startFrom ?? 10001,
        customerPrefix: updatedConfig.numbering?.customerPrefix || 'CUST',
      };

      // Log activity
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Numbering configuration updated',
        metadata: {
          updatedFields: Object.keys(updates),
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      res.status(200).json({
        success: true,
        data: numberingConfig,
        message: 'Numbering configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get Finance Configuration
   */
  async getFinanceConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      const organizationId = req.user.organizationId;
      const fullConfig = await getOrgConfig(organizationId);

      // Extract finance config section
      const financeConfig = {
        defaultPaymentMode: fullConfig.finance?.defaultPaymentMode || 'cash',
        enableCreditLimit: fullConfig.finance?.enableCreditLimit ?? false,
        currencyFormat: fullConfig.finance?.currencyFormat || 'INR',
        decimalPrecision: fullConfig.finance?.decimalPrecision ?? 2,
      };

      res.status(200).json({
        success: true,
        data: financeConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update Finance Configuration
   */
  async updateFinanceConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          success: false,
          error: 'Only organization administrators can update configuration',
        });
      }

      const organizationId = req.user.organizationId;
      const currentConfig = await getOrgConfig(organizationId);
      const updates = req.body;

      // Map finance config updates to full config structure
      const configUpdates: any = {
        finance: {
          ...(currentConfig.finance || {}),
          ...updates,
        },
      };

      // Merge updates
      const newConfig = deepMerge(currentConfig, configUpdates);

      // Update in database
      const orgIdBigInt = convertToBigInt(organizationId);
      if (!orgIdBigInt) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID',
        });
      }

      await prisma.organizationConfig.update({
        where: { organizationId: orgIdBigInt },
        data: {
          config: newConfig as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache
      clearOrgConfigCache(organizationId);

      // Get updated config
      const updatedConfig = await getOrgConfig(organizationId);

      // Extract finance config section
      const financeConfig = {
        defaultPaymentMode: updatedConfig.finance?.defaultPaymentMode || 'cash',
        enableCreditLimit: updatedConfig.finance?.enableCreditLimit ?? false,
        currencyFormat: updatedConfig.finance?.currencyFormat || 'INR',
        decimalPrecision: updatedConfig.finance?.decimalPrecision ?? 2,
      };

      // Log activity
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Finance configuration updated',
        metadata: {
          updatedFields: Object.keys(updates),
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      res.status(200).json({
        success: true,
        data: financeConfig,
        message: 'Finance configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get Feature Configuration
   */
  async getFeatureConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      const organizationId = req.user.organizationId;
      const fullConfig = await getOrgConfig(organizationId);

      // Extract feature config section (modules)
      const featureConfig = {
        sales: fullConfig.modules?.sales?.enabled ?? true,
        purchases: fullConfig.modules?.purchase?.enabled ?? true,
        stock: fullConfig.modules?.stock?.enabled ?? true,
        finance: fullConfig.modules?.accounting?.enabled ?? true,
        hr: fullConfig.modules?.hr?.enabled ?? false,
        crm: fullConfig.modules?.crm?.enabled ?? false,
        reports: fullConfig.reports?.allowCustomReports ?? true,
      };

      res.status(200).json({
        success: true,
        data: featureConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update Feature Configuration
   */
  async updateFeatureConfig(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.organizationId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated or organization ID not found',
        });
      }

      if (req.user.role !== 'ORG_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          success: false,
          error: 'Only organization administrators can update configuration',
        });
      }

      const organizationId = req.user.organizationId;
      const currentConfig = await getOrgConfig(organizationId);
      const updates = req.body;

      // Map feature config updates to full config structure
      const configUpdates: any = {
        modules: {
          ...(currentConfig.modules || {}),
        },
        reports: {
          ...(currentConfig.reports || {}),
        },
      };

      // Update module enables
      if (updates.sales !== undefined) {
        configUpdates.modules.sales = { ...(configUpdates.modules.sales || {}), enabled: updates.sales };
      }
      if (updates.purchases !== undefined) {
        configUpdates.modules.purchase = { ...(configUpdates.modules.purchase || {}), enabled: updates.purchases };
      }
      if (updates.stock !== undefined) {
        configUpdates.modules.stock = { ...(configUpdates.modules.stock || {}), enabled: updates.stock };
      }
      if (updates.finance !== undefined) {
        configUpdates.modules.accounting = { ...(configUpdates.modules.accounting || {}), enabled: updates.finance };
      }
      if (updates.hr !== undefined) {
        configUpdates.modules.hr = { ...(configUpdates.modules.hr || {}), enabled: updates.hr };
      }
      if (updates.crm !== undefined) {
        configUpdates.modules.crm = { ...(configUpdates.modules.crm || {}), enabled: updates.crm };
      }
      if (updates.reports !== undefined) {
        configUpdates.reports.allowCustomReports = updates.reports;
      }

      // Merge updates
      const newConfig = deepMerge(currentConfig, configUpdates);

      // Update in database
      const orgIdBigInt = convertToBigInt(organizationId);
      if (!orgIdBigInt) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID',
        });
      }

      await prisma.organizationConfig.update({
        where: { organizationId: orgIdBigInt },
        data: {
          config: newConfig as any,
          updatedAt: new Date(),
        },
      });

      // Clear cache
      clearOrgConfigCache(organizationId);

      // Get updated config
      const updatedConfig = await getOrgConfig(organizationId);

      // Extract feature config section
      const featureConfig = {
        sales: updatedConfig.modules?.sales?.enabled ?? true,
        purchases: updatedConfig.modules?.purchase?.enabled ?? true,
        stock: updatedConfig.modules?.stock?.enabled ?? true,
        finance: updatedConfig.modules?.accounting?.enabled ?? true,
        hr: updatedConfig.modules?.hr?.enabled ?? false,
        crm: updatedConfig.modules?.crm?.enabled ?? false,
        reports: updatedConfig.reports?.allowCustomReports ?? true,
      };

      // Log activity
      await logActivity({
        organizationId,
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        module: 'config',
        action: 'UPDATE',
        entityType: 'ORGANIZATION_CONFIG',
        entityId: organizationId,
        description: 'Feature configuration updated',
        metadata: {
          updatedFields: Object.keys(updates),
        },
        ip: req.ip || req.socket.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
      });

      res.status(200).json({
        success: true,
        data: featureConfig,
        message: 'Feature configuration updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

