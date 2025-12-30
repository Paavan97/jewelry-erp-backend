/**
 * Default Organization Configuration
 * 
 * This module provides default configurations for different business types:
 * - Base configuration (shared by all)
 * - Retailer-specific configuration
 * - Wholesaler-specific configuration
 * - Manufacturer-specific configuration
 */

export type TaxMode = 'include' | 'exclude';

export type BusinessType = 'RETAILER' | 'WHOLESALER' | 'MANUFACTURER';

export interface OrgConfig {
  modules: {
    sales: { enabled: boolean };
    purchase: { enabled: boolean };
    stock: { enabled: boolean };
    manufacturing: { enabled: boolean };
    accounting: { enabled: boolean };
  };
  pricing: {
    allowGrossWeight: boolean;
    allowNetWeight: boolean;
    allowStonePrice: boolean;
    allowMakingCharges: boolean;
    taxMode: TaxMode;
  };
  itemFields: {
    showPurity: boolean;
    showHallmark: boolean;
    showStoneDetails: boolean;
    showCertificate: boolean;
  };
  documents: {
    invoiceTemplates: string[];
    barcodeTemplates: string[];
  };
  reports: {
    allowCustomReports: boolean;
  };
  workflows: {
    requireApprovalForPurchase: boolean;
    requireApprovalForManufacturing: boolean;
  };
  permissions: {
    userRoles: string[];
  };
}

/**
 * Base default configuration shared by all business types
 */
export const baseDefaultConfig: OrgConfig = {
  modules: {
    sales: { enabled: true },
    purchase: { enabled: true },
    stock: { enabled: true },
    manufacturing: { enabled: false },
    accounting: { enabled: true },
  },

  pricing: {
    allowGrossWeight: true,
    allowNetWeight: true,
    allowStonePrice: true,
    allowMakingCharges: true,
    taxMode: 'include',
  },

  itemFields: {
    showPurity: true,
    showHallmark: true,
    showStoneDetails: true,
    showCertificate: false,
  },

  documents: {
    invoiceTemplates: ['default'],
    barcodeTemplates: ['default'],
  },

  reports: {
    allowCustomReports: true,
  },

  workflows: {
    requireApprovalForPurchase: false,
    requireApprovalForManufacturing: false,
  },

  permissions: {
    userRoles: ['admin', 'staff', 'auditor'],
  },
};

/**
 * Retailer-specific default configuration
 * 
 * Key differences:
 * - Manufacturing module disabled
 * - Gross weight pricing allowed
 * - Focus on sales and inventory management
 */
export const retailerDefaultConfig: OrgConfig = {
  modules: {
    sales: { enabled: true },
    purchase: { enabled: true },
    stock: { enabled: true },
    manufacturing: { enabled: false }, // Retailers don't manufacture
    accounting: { enabled: true },
  },

  pricing: {
    allowGrossWeight: true, // Primary pricing for retailers
    allowNetWeight: true,
    allowStonePrice: true,
    allowMakingCharges: true,
    taxMode: 'include',
  },

  itemFields: {
    showPurity: true,
    showHallmark: true,
    showStoneDetails: true,
    showCertificate: false,
  },

  documents: {
    invoiceTemplates: ['default', 'retail'],
    barcodeTemplates: ['default', 'barcode'],
  },

  reports: {
    allowCustomReports: true,
  },

  workflows: {
    requireApprovalForPurchase: false,
    requireApprovalForManufacturing: false,
  },

  permissions: {
    userRoles: ['admin', 'staff', 'auditor'],
  },
};

/**
 * Wholesaler-specific default configuration
 * 
 * Key differences:
 * - All pricing methods allowed for flexibility
 * - Bulk operations support
 * - Extended reporting
 */
export const wholesalerDefaultConfig: OrgConfig = {
  modules: {
    sales: { enabled: true },
    purchase: { enabled: true },
    stock: { enabled: true },
    manufacturing: { enabled: false },
    accounting: { enabled: true },
  },

  pricing: {
    allowGrossWeight: true, // All pricing allowed for wholesalers
    allowNetWeight: true,
    allowStonePrice: true,
    allowMakingCharges: true,
    taxMode: 'exclude', // Wholesalers typically show tax separately
  },

  itemFields: {
    showPurity: true,
    showHallmark: true,
    showStoneDetails: true,
    showCertificate: true, // Wholesalers often deal with certified items
  },

  documents: {
    invoiceTemplates: ['default', 'wholesale', 'bulk'],
    barcodeTemplates: ['default', 'barcode'],
  },

  reports: {
    allowCustomReports: true,
  },

  workflows: {
    requireApprovalForPurchase: false,
    requireApprovalForManufacturing: false,
  },

  permissions: {
    userRoles: ['admin', 'staff', 'auditor', 'sales_manager'],
  },
};

/**
 * Manufacturer-specific default configuration
 * 
 * Key differences:
 * - Manufacturing module enabled
 * - Approval workflows enabled for quality control
 * - Extended item fields for manufacturing details
 */
export const manufacturerDefaultConfig: OrgConfig = {
  modules: {
    sales: { enabled: true },
    purchase: { enabled: true },
    stock: { enabled: true },
    manufacturing: { enabled: true }, // Manufacturing enabled
    accounting: { enabled: true },
  },

  pricing: {
    allowGrossWeight: true,
    allowNetWeight: true,
    allowStonePrice: true,
    allowMakingCharges: true,
    taxMode: 'exclude',
  },

  itemFields: {
    showPurity: true,
    showHallmark: true,
    showStoneDetails: true,
    showCertificate: true,
  },

  documents: {
    invoiceTemplates: ['default', 'manufacturing', 'jobwork'],
    barcodeTemplates: ['default', 'barcode', 'manufacturing'],
  },

  reports: {
    allowCustomReports: true,
  },

  workflows: {
    requireApprovalForPurchase: true, // Approvals enabled for manufacturers
    requireApprovalForManufacturing: true, // Quality control for manufacturing
  },

  permissions: {
    userRoles: ['admin', 'staff', 'auditor', 'production_manager', 'quality_control'],
  },
};

/**
 * Helper function to get config by business type
 * 
 * @param businessType - Business type: 'RETAILER', 'WHOLESALER', or 'MANUFACTURER'
 * @returns Configuration object for the specified business type
 */
export function getConfigByBusinessType(businessType: BusinessType | string): OrgConfig {
  const businessTypeUpper = businessType.toUpperCase() as BusinessType;

  switch (businessTypeUpper) {
    case 'RETAILER':
      return retailerDefaultConfig;
    case 'WHOLESALER':
      return wholesalerDefaultConfig;
    case 'MANUFACTURER':
      return manufacturerDefaultConfig;
    default:
      return baseDefaultConfig;
  }
}

/**
 * Helper function to merge custom config with default config
 * 
 * @param businessType - Business type
 * @param customConfig - Custom configuration to merge
 * @returns Merged configuration
 */
export function mergeWithDefaultConfig(
  businessType: BusinessType | string,
  customConfig: Partial<OrgConfig> = {}
): OrgConfig {
  const defaultConfig = getConfigByBusinessType(businessType);
  
  // Deep merge the configs
  return {
    ...defaultConfig,
    modules: { ...defaultConfig.modules, ...(customConfig.modules || {}) },
    pricing: { ...defaultConfig.pricing, ...(customConfig.pricing || {}) },
    itemFields: { ...defaultConfig.itemFields, ...(customConfig.itemFields || {}) },
    documents: { ...defaultConfig.documents, ...(customConfig.documents || {}) },
    reports: { ...defaultConfig.reports, ...(customConfig.reports || {}) },
    workflows: { ...defaultConfig.workflows, ...(customConfig.workflows || {}) },
    permissions: { ...defaultConfig.permissions, ...(customConfig.permissions || {}) },
  };
}

