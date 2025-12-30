/**
 * Default Organization Configuration
 * 
 * This module provides default configurations for different business types:
 * - Base configuration (shared by all)
 * - Retailer-specific configuration
 * - Wholesaler-specific configuration
 * - Manufacturer-specific configuration
 */

/**
 * Base default configuration shared by all business types
 */
const baseDefaultConfig = {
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
    taxMode: 'include', // "include" | "exclude"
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
const retailerDefaultConfig = {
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
const wholesalerDefaultConfig = {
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
const manufacturerDefaultConfig = {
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
 * @param {string} businessType - Business type: 'RETAILER', 'WHOLESALER', or 'MANUFACTURER'
 * @returns {Object} Configuration object for the specified business type
 */
function getConfigByBusinessType(businessType) {
  const businessTypeUpper = businessType.toUpperCase();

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
 * @param {string} businessType - Business type
 * @param {Object} customConfig - Custom configuration to merge
 * @returns {Object} Merged configuration
 */
function mergeWithDefaultConfig(businessType, customConfig = {}) {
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

module.exports = {
  baseDefaultConfig,
  retailerDefaultConfig,
  wholesalerDefaultConfig,
  manufacturerDefaultConfig,
  getConfigByBusinessType,
  mergeWithDefaultConfig,
};

