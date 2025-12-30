/**
 * Organization Config Loader - Usage Examples
 * 
 * This file demonstrates real-world integration patterns
 */

import { Request, Response, NextFunction } from 'express';
import {
  getOrgConfig,
  isModuleEnabled,
  isFeatureEnabled,
  getConfigSection,
  clearOrgConfigCache,
} from '../services/orgConfigLoader.service';

/**
 * Example 1: Middleware to attach config to request
 */
export async function attachOrgConfigMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (req.user?.organizationId) {
      // Load and attach config to request object
      req.orgConfig = await getOrgConfig(req.user.organizationId);
    }
    next();
  } catch (error) {
    console.error('Failed to load org config:', error);
    // Continue without config (or return error based on requirements)
    next();
  }
}

/**
 * Example 2: Module-based route protection middleware
 */
export function requireModule(moduleName: 'sales' | 'purchase' | 'stock' | 'manufacturing' | 'accounting') {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const orgId = req.user?.organizationId;

      if (!orgId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const isEnabled = await isModuleEnabled(orgId, moduleName);

      if (!isEnabled) {
        return res.status(403).json({
          error: `The ${moduleName} module is not enabled for your organization`,
          module: moduleName,
        });
      }

      next();
    } catch (error) {
      console.error('Error checking module access:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

/**
 * Example 3: Get organization settings endpoint
 */
export async function getOrganizationSettings(req: Request, res: Response) {
  try {
    const orgId = req.user!.organizationId;
    const config = await getOrgConfig(orgId);

    res.json({
      success: true,
      data: {
        modules: config.modules,
        pricing: config.pricing,
        itemFields: config.itemFields,
        documents: config.documents,
        reports: config.reports,
        workflows: config.workflows,
        permissions: config.permissions,
      },
    });
  } catch (error) {
    console.error('Error fetching org settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load organization settings',
    });
  }
}

/**
 * Example 4: Update organization config
 */
export async function updateOrganizationConfig(req: Request, res: Response) {
  try {
    const orgId = req.user!.organizationId;
    const updates = req.body;

    // TODO: Add validation for updates
    // TODO: Check user permissions (only admins should update)

    // Update in database (using OrganizationConfigService)
    // const updated = await OrganizationConfigService.updateConfig(BigInt(orgId), updates);

    // Clear cache to force reload with new config
    clearOrgConfigCache(orgId);

    res.json({
      success: true,
      message: 'Configuration updated successfully',
    });
  } catch (error) {
    console.error('Error updating org config:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update configuration',
    });
  }
}

/**
 * Example 5: Feature-based UI configuration endpoint
 */
export async function getUIConfiguration(req: Request, res: Response) {
  try {
    const orgId = req.user!.organizationId;

    // Load all relevant sections
    const [modules, itemFields, documents, pricing] = await Promise.all([
      getConfigSection(orgId, 'modules'),
      getConfigSection(orgId, 'itemFields'),
      getConfigSection(orgId, 'documents'),
      getConfigSection(orgId, 'pricing'),
    ]);

    // Build UI configuration
    const uiConfig = {
      // Available menu items based on enabled modules
      navigation: {
        sales: modules.sales.enabled,
        purchase: modules.purchase.enabled,
        stock: modules.stock.enabled,
        manufacturing: modules.manufacturing.enabled,
        accounting: modules.accounting.enabled,
      },

      // Item form fields to show
      itemForm: {
        showPurity: itemFields.showPurity,
        showHallmark: itemFields.showHallmark,
        showStoneDetails: itemFields.showStoneDetails,
        showCertificate: itemFields.showCertificate,
      },

      // Pricing options available
      pricing: {
        grossWeightEnabled: pricing.allowGrossWeight,
        netWeightEnabled: pricing.allowNetWeight,
        stonePriceEnabled: pricing.allowStonePrice,
        makingChargesEnabled: pricing.allowMakingCharges,
        taxMode: pricing.taxMode,
      },

      // Available templates
      templates: {
        invoices: documents.invoiceTemplates,
        barcodes: documents.barcodeTemplates,
      },
    };

    res.json({
      success: true,
      data: uiConfig,
    });
  } catch (error) {
    console.error('Error fetching UI config:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load UI configuration',
    });
  }
}

/**
 * Example 6: Create purchase order with approval workflow
 */
export async function createPurchaseOrder(req: Request, res: Response) {
  try {
    const orgId = req.user!.organizationId;
    const orderData = req.body;

    // Get workflow configuration
    const workflows = await getConfigSection(orgId, 'workflows');

    // Determine order status based on config
    const status = workflows.requireApprovalForPurchase ? 'PENDING' : 'APPROVED';

    // Create order with appropriate status
    const order = {
      ...orderData,
      status,
      organizationId: orgId,
      createdBy: req.user!.id,
    };

    // TODO: Save order to database

    res.json({
      success: true,
      data: order,
      message: workflows.requireApprovalForPurchase
        ? 'Purchase order created and sent for approval'
        : 'Purchase order created and approved',
    });
  } catch (error) {
    console.error('Error creating purchase order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create purchase order',
    });
  }
}

/**
 * Example 7: Calculate item price based on config
 */
export async function calculateItemPrice(req: Request, res: Response) {
  try {
    const orgId = req.user!.organizationId;
    const item = req.body;

    // Get pricing configuration
    const pricing = await getConfigSection(orgId, 'pricing');

    let totalPrice = 0;

    // Add components based on what's allowed
    if (pricing.allowGrossWeight && item.grossWeight && item.ratePerGram) {
      totalPrice += item.grossWeight * item.ratePerGram;
    }

    if (pricing.allowNetWeight && item.netWeight && item.ratePerGram) {
      totalPrice += item.netWeight * item.ratePerGram;
    }

    if (pricing.allowStonePrice && item.stonePrice) {
      totalPrice += item.stonePrice;
    }

    if (pricing.allowMakingCharges && item.makingCharges) {
      totalPrice += item.makingCharges;
    }

    // Apply tax based on mode
    const taxRate = 0.03; // 3% tax
    let finalPrice = totalPrice;
    let taxAmount = 0;

    if (pricing.taxMode === 'exclude') {
      taxAmount = totalPrice * taxRate;
      finalPrice = totalPrice + taxAmount;
    } else {
      // Tax already included in price
      taxAmount = (totalPrice * taxRate) / (1 + taxRate);
    }

    res.json({
      success: true,
      data: {
        basePrice: totalPrice,
        taxAmount: taxAmount.toFixed(2),
        finalPrice: finalPrice.toFixed(2),
        taxMode: pricing.taxMode,
        breakdown: {
          weightCharges: pricing.allowGrossWeight || pricing.allowNetWeight,
          stoneCharges: pricing.allowStonePrice ? item.stonePrice || 0 : 0,
          makingCharges: pricing.allowMakingCharges ? item.makingCharges || 0 : 0,
        },
      },
    });
  } catch (error) {
    console.error('Error calculating price:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate price',
    });
  }
}

/**
 * Example 8: Check user permission based on config
 */
export async function checkUserPermission(
  orgId: string,
  userId: string,
  userRole: string,
  requiredRole: string
): Promise<boolean> {
  try {
    const permissions = await getConfigSection(orgId, 'permissions');

    // Check if the user's role is in the allowed roles
    const allowedRoles = permissions.userRoles;

    // Check if required role is available for this organization
    if (!allowedRoles.includes(requiredRole)) {
      console.log(`Role ${requiredRole} not available for this organization`);
      return false;
    }

    // Check if user has the required role
    return userRole === requiredRole;
  } catch (error) {
    console.error('Error checking permission:', error);
    return false;
  }
}

/**
 * Example 9: Get available features for organization
 */
export async function getAvailableFeatures(req: Request, res: Response) {
  try {
    const orgId = req.user!.organizationId;

    // Check all features
    const features = {
      manufacturing: await isModuleEnabled(orgId, 'manufacturing'),
      sales: await isModuleEnabled(orgId, 'sales'),
      purchase: await isModuleEnabled(orgId, 'purchase'),
      stock: await isModuleEnabled(orgId, 'stock'),
      accounting: await isModuleEnabled(orgId, 'accounting'),

      grossWeightPricing: await isFeatureEnabled(orgId, 'pricing.allowGrossWeight'),
      netWeightPricing: await isFeatureEnabled(orgId, 'pricing.allowNetWeight'),
      stonePricing: await isFeatureEnabled(orgId, 'pricing.allowStonePrice'),
      makingCharges: await isFeatureEnabled(orgId, 'pricing.allowMakingCharges'),

      showCertificates: await isFeatureEnabled(orgId, 'itemFields.showCertificate'),
      showHallmark: await isFeatureEnabled(orgId, 'itemFields.showHallmark'),
      showPurity: await isFeatureEnabled(orgId, 'itemFields.showPurity'),

      purchaseApproval: await isFeatureEnabled(
        orgId,
        'workflows.requireApprovalForPurchase'
      ),
      manufacturingApproval: await isFeatureEnabled(
        orgId,
        'workflows.requireApprovalForManufacturing'
      ),

      customReports: await isFeatureEnabled(orgId, 'reports.allowCustomReports'),
    };

    res.json({
      success: true,
      data: features,
    });
  } catch (error) {
    console.error('Error getting features:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get available features',
    });
  }
}

/**
 * Example Route Setup
 */
/*
import { Router } from 'express';

const router = Router();

// Attach config to all requests
router.use(attachOrgConfigMiddleware);

// Protected routes
router.get('/settings', getOrganizationSettings);
router.put('/settings', updateOrganizationConfig);
router.get('/ui-config', getUIConfiguration);
router.get('/features', getAvailableFeatures);

// Module-specific routes
router.post('/purchase-orders', 
  requireModule('purchase'),
  createPurchaseOrder
);

router.post('/manufacturing-orders',
  requireModule('manufacturing'),
  createManufacturingOrder
);

router.post('/sales/invoice',
  requireModule('sales'),
  createInvoice
);

export default router;
*/

