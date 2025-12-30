/**
 * Organization Config Loader Service Tests
 * 
 * These tests demonstrate usage and verify functionality
 */

import {
  getOrgConfig,
  getOrgConfigWithFallback,
  clearOrgConfigCache,
  clearAllOrgConfigCache,
  isModuleEnabled,
  isFeatureEnabled,
  getConfigSection,
  getCacheStats,
  preloadOrgConfigs,
} from '../orgConfigLoader.service';

describe('OrgConfigLoader Service', () => {
  const testOrgId = '123456';

  beforeEach(() => {
    // Clear cache before each test
    clearAllOrgConfigCache();
  });

  describe('getOrgConfig', () => {
    it('should load organization config from database', async () => {
      const config = await getOrgConfig(testOrgId);

      expect(config).toBeDefined();
      expect(config.modules).toBeDefined();
      expect(config.pricing).toBeDefined();
      expect(config.itemFields).toBeDefined();
    });

    it('should cache the configuration', async () => {
      // First call - should query database
      const config1 = await getOrgConfig(testOrgId);

      // Second call - should use cache
      const config2 = await getOrgConfig(testOrgId);

      expect(config1).toEqual(config2);

      const stats = getCacheStats();
      expect(stats.totalEntries).toBe(1);
    });

    it('should throw error if org config not found', async () => {
      await expect(getOrgConfig('999999')).rejects.toThrow(
        'Organization configuration not found'
      );
    });
  });

  describe('getOrgConfigWithFallback', () => {
    it('should return config if found', async () => {
      const config = await getOrgConfigWithFallback(testOrgId);

      expect(config).toBeDefined();
    });

    it('should return default config if org not found', async () => {
      const config = await getOrgConfigWithFallback('999999', 'RETAILER');

      expect(config).toBeDefined();
      expect(config.modules.manufacturing.enabled).toBe(false); // Retailer default
    });
  });

  describe('isModuleEnabled', () => {
    it('should check if sales module is enabled', async () => {
      const isEnabled = await isModuleEnabled(testOrgId, 'sales');

      expect(typeof isEnabled).toBe('boolean');
    });

    it('should check if manufacturing module is enabled', async () => {
      const isEnabled = await isModuleEnabled(testOrgId, 'manufacturing');

      expect(typeof isEnabled).toBe('boolean');
    });

    it('should return false if org not found', async () => {
      const isEnabled = await isModuleEnabled('999999', 'sales');

      expect(isEnabled).toBe(false);
    });
  });

  describe('isFeatureEnabled', () => {
    it('should check nested feature with dot notation', async () => {
      const allowGrossWeight = await isFeatureEnabled(
        testOrgId,
        'pricing.allowGrossWeight'
      );

      expect(typeof allowGrossWeight).toBe('boolean');
    });

    it('should return false for non-existent feature', async () => {
      const nonExistent = await isFeatureEnabled(testOrgId, 'nonExistent.feature');

      expect(nonExistent).toBe(false);
    });
  });

  describe('getConfigSection', () => {
    it('should get modules section', async () => {
      const modules = await getConfigSection(testOrgId, 'modules');

      expect(modules).toBeDefined();
      expect(modules.sales).toBeDefined();
      expect(modules.purchase).toBeDefined();
      expect(modules.manufacturing).toBeDefined();
    });

    it('should get pricing section', async () => {
      const pricing = await getConfigSection(testOrgId, 'pricing');

      expect(pricing).toBeDefined();
      expect(pricing.taxMode).toBeDefined();
      expect(['include', 'exclude']).toContain(pricing.taxMode);
    });

    it('should get workflows section', async () => {
      const workflows = await getConfigSection(testOrgId, 'workflows');

      expect(workflows).toBeDefined();
      expect(typeof workflows.requireApprovalForPurchase).toBe('boolean');
    });
  });

  describe('Cache Management', () => {
    it('should clear specific org cache', async () => {
      // Load config to cache it
      await getOrgConfig(testOrgId);

      let stats = getCacheStats();
      expect(stats.totalEntries).toBe(1);

      // Clear cache
      clearOrgConfigCache(testOrgId);

      stats = getCacheStats();
      expect(stats.totalEntries).toBe(0);
    });

    it('should clear all cache', async () => {
      // Load multiple configs
      await getOrgConfig(testOrgId);
      await getOrgConfig('789');

      let stats = getCacheStats();
      expect(stats.totalEntries).toBeGreaterThan(0);

      // Clear all
      clearAllOrgConfigCache();

      stats = getCacheStats();
      expect(stats.totalEntries).toBe(0);
    });

    it('should get cache statistics', async () => {
      await getOrgConfig(testOrgId);

      const stats = getCacheStats();

      expect(stats.totalEntries).toBeGreaterThanOrEqual(0);
      expect(stats.validEntries).toBeGreaterThanOrEqual(0);
      expect(stats.cacheTTL).toBe(5 * 60 * 1000); // 5 minutes
    });
  });

  describe('Preload Configs', () => {
    it('should preload multiple configs', async () => {
      const orgIds = [testOrgId, '789', '101112'];

      await preloadOrgConfigs(orgIds);

      const stats = getCacheStats();
      expect(stats.totalEntries).toBeGreaterThan(0);
    });
  });

  describe('Deep Merge Logic', () => {
    it('should merge custom config with defaults', async () => {
      // Assuming testOrgId has some custom overrides
      const config = await getOrgConfig(testOrgId);

      // Should have all default fields
      expect(config.modules).toBeDefined();
      expect(config.modules.sales).toBeDefined();
      expect(config.modules.purchase).toBeDefined();
      expect(config.modules.stock).toBeDefined();
      expect(config.modules.manufacturing).toBeDefined();
      expect(config.modules.accounting).toBeDefined();

      // Should have pricing config
      expect(config.pricing).toBeDefined();
      expect(config.pricing.allowGrossWeight).toBeDefined();
      expect(config.pricing.allowNetWeight).toBeDefined();
      expect(config.pricing.taxMode).toBeDefined();

      // Should have item fields
      expect(config.itemFields).toBeDefined();
      expect(config.itemFields.showPurity).toBeDefined();
      expect(config.itemFields.showHallmark).toBeDefined();
    });
  });
});

/**
 * Integration Test Examples
 * These demonstrate real-world usage patterns
 */
describe('OrgConfigLoader - Integration Examples', () => {
  const retailerOrgId = '123456'; // Retailer organization
  const manufacturerOrgId = '789'; // Manufacturer organization

  beforeEach(() => {
    clearAllOrgConfigCache();
  });

  it('Example: Check if manufacturing is available', async () => {
    const hasManufacturing = await isModuleEnabled(
      manufacturerOrgId,
      'manufacturing'
    );

    if (hasManufacturing) {
      console.log('✓ Manufacturing module is enabled');
      // Show manufacturing features
    } else {
      console.log('✗ Manufacturing module is disabled');
      // Hide manufacturing features
    }

    expect(typeof hasManufacturing).toBe('boolean');
  });

  it('Example: Get pricing configuration for invoice', async () => {
    const pricing = await getConfigSection(retailerOrgId, 'pricing');

    // Use pricing config to calculate invoice
    const invoice = {
      grossWeightAllowed: pricing.allowGrossWeight,
      netWeightAllowed: pricing.allowNetWeight,
      stoneChargesAllowed: pricing.allowStonePrice,
      makingChargesAllowed: pricing.allowMakingCharges,
      taxMode: pricing.taxMode,
    };

    console.log('Invoice configuration:', invoice);

    expect(invoice.taxMode).toMatch(/include|exclude/);
  });

  it('Example: Conditional workflow', async () => {
    const config = await getOrgConfig(manufacturerOrgId);

    // Check if purchase approval is required
    if (config.workflows.requireApprovalForPurchase) {
      console.log('✓ Purchase requires approval');
      // Create purchase order with PENDING status
    } else {
      console.log('✓ Purchase auto-approved');
      // Create purchase order with APPROVED status
    }

    expect(typeof config.workflows.requireApprovalForPurchase).toBe('boolean');
  });

  it('Example: Bulk config loading for reports', async () => {
    const orgIds = [retailerOrgId, manufacturerOrgId];

    // Preload all configs
    await preloadOrgConfigs(orgIds);

    // Generate reports (all configs are cached now)
    const reports = await Promise.all(
      orgIds.map(async (orgId) => {
        const config = await getOrgConfig(orgId); // Cache hit!
        return {
          orgId,
          hasManufacturing: config.modules.manufacturing.enabled,
          taxMode: config.pricing.taxMode,
        };
      })
    );

    console.log('Reports:', reports);

    expect(reports).toHaveLength(2);
  });

  it('Example: Feature flag usage', async () => {
    const showCertificate = await isFeatureEnabled(
      retailerOrgId,
      'itemFields.showCertificate'
    );
    const showPurity = await isFeatureEnabled(retailerOrgId, 'itemFields.showPurity');

    const itemFormFields = {
      certificate: showCertificate ? 'visible' : 'hidden',
      purity: showPurity ? 'visible' : 'hidden',
    };

    console.log('Item form fields:', itemFormFields);

    expect(typeof itemFormFields.certificate).toBe('string');
  });
});

