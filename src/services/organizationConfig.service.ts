/**
 * Organization Configuration Service
 * 
 * Handles CRUD operations for organization configurations
 */

import prisma from '../core/db';
import {
  OrgConfig,
  BusinessType,
  getConfigByBusinessType,
  mergeWithDefaultConfig,
} from '../config/defaultOrgConfig';

export class OrganizationConfigService {
  /**
   * Create default configuration for a new organization
   * 
   * @param organizationId - Organization ID (BigInt)
   * @param businessType - Business type
   * @returns Created configuration
   */
  static async createDefaultConfig(
    organizationId: bigint,
    businessType: BusinessType
  ) {
    const defaultConfig = getConfigByBusinessType(businessType);

    const orgConfig = await prisma.organizationConfig.create({
      data: {
        organizationId,
        businessType: businessType as any,
        config: defaultConfig as any,
      },
    });

    return orgConfig;
  }

  /**
   * Get organization configuration
   * 
   * @param organizationId - Organization ID (BigInt)
   * @returns Organization configuration or null
   */
  static async getConfig(organizationId: bigint) {
    const orgConfig = await prisma.organizationConfig.findUnique({
      where: { organizationId },
    });

    return orgConfig;
  }

  /**
   * Update organization configuration
   * 
   * @param organizationId - Organization ID (BigInt)
   * @param updates - Partial configuration updates
   * @returns Updated configuration
   */
  static async updateConfig(
    organizationId: bigint,
    updates: Partial<OrgConfig>
  ) {
    const existing = await this.getConfig(organizationId);

    if (!existing) {
      throw new Error('Organization configuration not found');
    }

    // Merge updates with existing config
    const mergedConfig = {
      ...existing.config,
      ...updates,
      modules: { ...(existing.config as any).modules, ...(updates.modules || {}) },
      pricing: { ...(existing.config as any).pricing, ...(updates.pricing || {}) },
      itemFields: { ...(existing.config as any).itemFields, ...(updates.itemFields || {}) },
      documents: { ...(existing.config as any).documents, ...(updates.documents || {}) },
      reports: { ...(existing.config as any).reports, ...(updates.reports || {}) },
      workflows: { ...(existing.config as any).workflows, ...(updates.workflows || {}) },
      permissions: { ...(existing.config as any).permissions, ...(updates.permissions || {}) },
    };

    const updated = await prisma.organizationConfig.update({
      where: { organizationId },
      data: {
        config: mergedConfig as any,
      },
    });

    return updated;
  }

  /**
   * Reset configuration to business type defaults
   * 
   * @param organizationId - Organization ID (BigInt)
   * @returns Updated configuration with defaults
   */
  static async resetToDefaults(organizationId: bigint) {
    const existing = await this.getConfig(organizationId);

    if (!existing) {
      throw new Error('Organization configuration not found');
    }

    const defaultConfig = getConfigByBusinessType(existing.businessType);

    const updated = await prisma.organizationConfig.update({
      where: { organizationId },
      data: {
        config: defaultConfig as any,
      },
    });

    return updated;
  }

  /**
   * Check if a specific module is enabled for an organization
   * 
   * @param organizationId - Organization ID (BigInt)
   * @param moduleName - Module name (e.g., 'manufacturing', 'sales')
   * @returns True if module is enabled
   */
  static async isModuleEnabled(
    organizationId: bigint,
    moduleName: keyof OrgConfig['modules']
  ): Promise<boolean> {
    const config = await this.getConfig(organizationId);

    if (!config) {
      return false;
    }

    const modules = (config.config as any).modules;
    return modules[moduleName]?.enabled || false;
  }

  /**
   * Get configuration by business type (for preview/comparison)
   * 
   * @param businessType - Business type
   * @returns Default configuration for the business type
   */
  static getDefaultConfigByType(businessType: BusinessType): OrgConfig {
    return getConfigByBusinessType(businessType);
  }

  /**
   * Validate configuration structure
   * 
   * @param config - Configuration to validate
   * @returns True if valid, throws error otherwise
   */
  static validateConfig(config: any): boolean {
    const requiredKeys = [
      'modules',
      'pricing',
      'itemFields',
      'documents',
      'reports',
      'workflows',
      'permissions',
    ];

    for (const key of requiredKeys) {
      if (!(key in config)) {
        throw new Error(`Missing required configuration key: ${key}`);
      }
    }

    // Validate modules
    const requiredModules = ['sales', 'purchase', 'stock', 'manufacturing', 'accounting'];
    for (const module of requiredModules) {
      if (!(module in config.modules)) {
        throw new Error(`Missing required module: ${module}`);
      }
      if (typeof config.modules[module].enabled !== 'boolean') {
        throw new Error(`Module ${module}.enabled must be a boolean`);
      }
    }

    // Validate pricing
    if (typeof config.pricing.allowGrossWeight !== 'boolean') {
      throw new Error('pricing.allowGrossWeight must be a boolean');
    }
    if (!['include', 'exclude'].includes(config.pricing.taxMode)) {
      throw new Error('pricing.taxMode must be "include" or "exclude"');
    }

    return true;
  }
}

export default OrganizationConfigService;

