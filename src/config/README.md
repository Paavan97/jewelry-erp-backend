# Organization Configuration Module

This module provides default configurations for different business types in the Jewellery ERP system.

## Business Types

### 1. **Retailer** (`RETAILER`)
- **Focus**: Sales and inventory management
- **Key Features**:
  - Manufacturing module disabled
  - Gross weight pricing as primary method
  - Standard invoicing templates
  - Basic user roles (admin, staff, auditor)

### 2. **Wholesaler** (`WHOLESALER`)
- **Focus**: Bulk operations and flexible pricing
- **Key Features**:
  - All pricing methods enabled
  - Tax shown separately (exclude mode)
  - Certificate tracking enabled
  - Extended user roles (includes sales_manager)
  - Multiple invoice templates (wholesale, bulk)

### 3. **Manufacturer** (`MANUFACTURER`)
- **Focus**: Production and quality control
- **Key Features**:
  - Manufacturing module enabled
  - Approval workflows for purchase and manufacturing
  - Certificate tracking enabled
  - Extended user roles (production_manager, quality_control)
  - Manufacturing-specific templates (jobwork)

## Configuration Structure

```javascript
{
  modules: {
    sales: { enabled: boolean },
    purchase: { enabled: boolean },
    stock: { enabled: boolean },
    manufacturing: { enabled: boolean },
    accounting: { enabled: boolean }
  },

  pricing: {
    allowGrossWeight: boolean,
    allowNetWeight: boolean,
    allowStonePrice: boolean,
    allowMakingCharges: boolean,
    taxMode: "include" | "exclude"
  },

  itemFields: {
    showPurity: boolean,
    showHallmark: boolean,
    showStoneDetails: boolean,
    showCertificate: boolean
  },

  documents: {
    invoiceTemplates: string[],
    barcodeTemplates: string[]
  },

  reports: {
    allowCustomReports: boolean
  },

  workflows: {
    requireApprovalForPurchase: boolean,
    requireApprovalForManufacturing: boolean
  },

  permissions: {
    userRoles: string[]
  }
}
```

## Usage

### JavaScript/CommonJS

```javascript
const {
  retailerDefaultConfig,
  wholesalerDefaultConfig,
  manufacturerDefaultConfig,
  getConfigByBusinessType,
  mergeWithDefaultConfig
} = require('./defaultOrgConfig.js');

// Get config by business type
const config = getConfigByBusinessType('RETAILER');

// Merge with custom config
const customConfig = mergeWithDefaultConfig('WHOLESALER', {
  modules: {
    sales: { enabled: false }  // Override specific settings
  }
});
```

### TypeScript

```typescript
import {
  OrgConfig,
  BusinessType,
  retailerDefaultConfig,
  wholesalerDefaultConfig,
  manufacturerDefaultConfig,
  getConfigByBusinessType,
  mergeWithDefaultConfig
} from './defaultOrgConfig';

// Get config by business type
const config: OrgConfig = getConfigByBusinessType('RETAILER');

// Merge with custom config
const customConfig: OrgConfig = mergeWithDefaultConfig('WHOLESALER', {
  modules: {
    sales: { enabled: false }  // Override specific settings
  }
});
```

## Integration with Database

When creating a new organization, you can:

1. Get the default config based on business type
2. Store it in the `organization_configs` table
3. Allow users to customize their config later

Example:

```typescript
import prisma from '../core/db';
import { getConfigByBusinessType } from '../config/defaultOrgConfig';

async function createOrganizationWithConfig(orgId: bigint, businessType: string) {
  const defaultConfig = getConfigByBusinessType(businessType);
  
  await prisma.organizationConfig.create({
    data: {
      organizationId: orgId,
      businessType: businessType as any,
      config: defaultConfig
    }
  });
}
```

## Customization

Organizations can customize their configuration after creation:

```typescript
async function updateOrganizationConfig(orgId: bigint, updates: Partial<OrgConfig>) {
  const existing = await prisma.organizationConfig.findUnique({
    where: { organizationId: orgId }
  });

  if (existing) {
    const mergedConfig = mergeWithDefaultConfig(
      existing.businessType,
      { ...existing.config, ...updates }
    );

    await prisma.organizationConfig.update({
      where: { organizationId: orgId },
      data: { config: mergedConfig }
    });
  }
}
```

## Features by Business Type

| Feature | Retailer | Wholesaler | Manufacturer |
|---------|----------|------------|--------------|
| Manufacturing Module | ❌ | ❌ | ✅ |
| All Pricing Methods | ✅ | ✅ | ✅ |
| Certificate Tracking | ❌ | ✅ | ✅ |
| Purchase Approval | ❌ | ❌ | ✅ |
| Manufacturing Approval | ❌ | ❌ | ✅ |
| Custom Reports | ✅ | ✅ | ✅ |
| Tax Mode | Include | Exclude | Exclude |

## Adding New Configuration Options

To add new configuration options:

1. Update the `OrgConfig` interface in the TypeScript version
2. Add the new option to all config objects (base, retailer, wholesaler, manufacturer)
3. Update the `mergeWithDefaultConfig` function to handle the new option
4. Update this README with the new option documentation

## Notes

- All configurations use deep merge when combining custom configs with defaults
- Tax mode defaults: `include` for retailers, `exclude` for wholesalers and manufacturers
- User roles can be extended per business type
- Document templates are customizable and can include business-specific templates

