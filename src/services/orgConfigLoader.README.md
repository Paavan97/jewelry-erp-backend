# Organization Config Loader Service

A high-performance service for loading, merging, and caching organization configurations.

## Features

✅ **Database Integration** - Loads configs from `organization_configs` table
✅ **Deep Merge** - Intelligently merges custom configs with business type defaults
✅ **In-Memory Caching** - 5-minute TTL cache for optimal performance
✅ **Type Safety** - Full TypeScript support with proper types
✅ **Helper Functions** - Module checks, feature flags, and more
✅ **Cache Management** - Clear, preload, and monitor cache

## Installation

```typescript
import {
  getOrgConfig,
  clearOrgConfigCache,
  isModuleEnabled,
} from './services/orgConfigLoader.service';
```

## Core Function: `getOrgConfig()`

### Basic Usage

```typescript
// Get complete organization configuration
const config = await getOrgConfig(organizationId);

console.log(config.modules.manufacturing.enabled);
console.log(config.pricing.taxMode);
console.log(config.permissions.userRoles);
```

### How It Works

1. **Check Cache** - Returns cached config if valid (< 5 minutes old)
2. **Load from DB** - Fetches from `organization_configs` table
3. **Get Defaults** - Retrieves business type defaults
4. **Deep Merge** - Merges custom config with defaults
5. **Cache Result** - Stores in memory cache
6. **Return Config** - Returns final effective configuration

## Deep Merge Logic

The service uses intelligent deep merge:

```typescript
// Default Config (Retailer)
{
  modules: { manufacturing: { enabled: false } },
  pricing: { allowGrossWeight: true, taxMode: 'include' }
}

// Custom Config (from DB)
{
  modules: { manufacturing: { enabled: true } },
  pricing: { taxMode: 'exclude' }
}

// Result (Deep Merged)
{
  modules: { manufacturing: { enabled: true } },
  pricing: { allowGrossWeight: true, taxMode: 'exclude' }
}
```

**Rules:**
- Objects are recursively merged
- Arrays are replaced (not merged)
- Custom values override defaults
- Missing values use defaults

## API Reference

### Main Functions

#### `getOrgConfig(organizationId)`
Get complete organization configuration with caching.

```typescript
const config = await getOrgConfig('12345');
// or
const config = await getOrgConfig(BigInt('12345'));
```

**Returns:** `Promise<OrgConfig>`
**Throws:** Error if organization config not found

---

#### `getOrgConfigWithFallback(organizationId, businessType?)`
Get config with fallback to defaults if not found.

```typescript
const config = await getOrgConfigWithFallback('12345', 'RETAILER');
```

**Returns:** `Promise<OrgConfig>` (never throws)

---

### Helper Functions

#### `isModuleEnabled(organizationId, moduleName)`
Check if a specific module is enabled.

```typescript
const canManufacture = await isModuleEnabled(orgId, 'manufacturing');
const canSell = await isModuleEnabled(orgId, 'sales');

if (canManufacture) {
  // Show manufacturing features
}
```

**Returns:** `Promise<boolean>`

---

#### `isFeatureEnabled(organizationId, path)`
Check if a feature is enabled using dot notation.

```typescript
const allowGrossWeight = await isFeatureEnabled(orgId, 'pricing.allowGrossWeight');
const showCertificate = await isFeatureEnabled(orgId, 'itemFields.showCertificate');
const requireApproval = await isFeatureEnabled(orgId, 'workflows.requireApprovalForPurchase');
```

**Returns:** `Promise<boolean>`

---

#### `getConfigSection(organizationId, section)`
Get a specific section of the configuration.

```typescript
const modules = await getConfigSection(orgId, 'modules');
const pricing = await getConfigSection(orgId, 'pricing');
const workflows = await getConfigSection(orgId, 'workflows');
```

**Returns:** `Promise<OrgConfig[section]>`

---

### Cache Management

#### `clearOrgConfigCache(organizationId)`
Clear cache for a specific organization.

```typescript
// Call this after updating organization config
await prisma.organizationConfig.update({ /* ... */ });
clearOrgConfigCache(organizationId);
```

---

#### `clearAllOrgConfigCache()`
Clear all cached configurations.

```typescript
// Call this during system maintenance or restart
clearAllOrgConfigCache();
```

---

#### `preloadOrgConfigs(organizationIds)`
Warm up cache by preloading multiple configs.

```typescript
// At application startup
const activeOrgs = await prisma.organization.findMany({
  where: { isActive: true },
  select: { id: true }
});

await preloadOrgConfigs(activeOrgs.map(org => org.id));
```

---

#### `getCacheStats()`
Get cache statistics for monitoring.

```typescript
const stats = getCacheStats();
console.log(`Cache size: ${stats.totalEntries}`);
console.log(`Valid entries: ${stats.validEntries}`);
console.log(`Expired entries: ${stats.expiredEntries}`);
```

**Returns:**
```typescript
{
  totalEntries: number;
  validEntries: number;
  expiredEntries: number;
  cacheTTL: number;
}
```

---

## Usage Examples

### 1. Basic Configuration Loading

```typescript
import { getOrgConfig } from './services/orgConfigLoader.service';

async function loadOrgSettings(organizationId: string) {
  const config = await getOrgConfig(organizationId);
  
  return {
    canManufacture: config.modules.manufacturing.enabled,
    taxMode: config.pricing.taxMode,
    userRoles: config.permissions.userRoles,
  };
}
```

### 2. Feature-Based Route Protection

```typescript
import { isModuleEnabled } from './services/orgConfigLoader.service';
import { Request, Response, NextFunction } from 'express';

async function requireModule(moduleName: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const orgId = req.user?.organizationId;
    
    if (!orgId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const isEnabled = await isModuleEnabled(orgId, moduleName as any);
    
    if (!isEnabled) {
      return res.status(403).json({
        error: `Module '${moduleName}' is not enabled for your organization`
      });
    }
    
    next();
  };
}

// Usage in routes
router.post('/manufacturing/orders', 
  requireModule('manufacturing'),
  createManufacturingOrder
);
```

### 3. Dynamic UI Configuration

```typescript
import { getConfigSection } from './services/orgConfigLoader.service';

async function getUISettings(organizationId: string) {
  const [modules, itemFields, documents] = await Promise.all([
    getConfigSection(organizationId, 'modules'),
    getConfigSection(organizationId, 'itemFields'),
    getConfigSection(organizationId, 'documents'),
  ]);
  
  return {
    availableModules: Object.keys(modules).filter(
      key => modules[key as keyof typeof modules].enabled
    ),
    itemFieldsConfig: itemFields,
    templates: documents,
  };
}
```

### 4. Config Update with Cache Invalidation

```typescript
import { clearOrgConfigCache } from './services/orgConfigLoader.service';
import prisma from '../core/db';

async function updateOrganizationConfig(
  organizationId: bigint,
  updates: Partial<OrgConfig>
) {
  // Update in database
  await prisma.organizationConfig.update({
    where: { organizationId },
    data: { config: updates as any }
  });
  
  // Clear cache to force reload
  clearOrgConfigCache(organizationId);
  
  console.log(`Config updated and cache cleared for org: ${organizationId}`);
}
```

### 5. Conditional Business Logic

```typescript
import { getOrgConfig } from './services/orgConfigLoader.service';

async function createPurchaseOrder(organizationId: string, orderData: any) {
  const config = await getOrgConfig(organizationId);
  
  // Check if approval is required
  if (config.workflows.requireApprovalForPurchase) {
    // Create order with pending status
    return createPendingOrder(orderData);
  } else {
    // Create and approve immediately
    return createApprovedOrder(orderData);
  }
}
```

### 6. Pricing Calculation Based on Config

```typescript
import { getConfigSection } from './services/orgConfigLoader.service';

async function calculatePrice(organizationId: string, item: any) {
  const pricing = await getConfigSection(organizationId, 'pricing');
  
  let totalPrice = 0;
  
  if (pricing.allowGrossWeight) {
    totalPrice += item.grossWeight * item.ratePerGram;
  }
  
  if (pricing.allowStonePrice) {
    totalPrice += item.stonePrice;
  }
  
  if (pricing.allowMakingCharges) {
    totalPrice += item.makingCharges;
  }
  
  // Apply tax based on mode
  if (pricing.taxMode === 'include') {
    // Tax already included
    return totalPrice;
  } else {
    // Add tax separately
    return totalPrice + (totalPrice * 0.03); // 3% tax
  }
}
```

### 7. Bulk Operations with Cache Preloading

```typescript
import { preloadOrgConfigs, getOrgConfig } from './services/orgConfigLoader.service';

async function generateReportsForMultipleOrgs(organizationIds: string[]) {
  // Preload all configs at once
  await preloadOrgConfigs(organizationIds);
  
  // Now all subsequent getOrgConfig calls will be cached
  const reports = await Promise.all(
    organizationIds.map(async (orgId) => {
      const config = await getOrgConfig(orgId); // Cache hit!
      return generateReport(orgId, config);
    })
  );
  
  return reports;
}
```

## Performance Considerations

### Cache Hit Rate
- First call: Database query (~10-50ms)
- Subsequent calls (< 5min): Memory cache (~0.1ms)
- **~100-500x faster** for cached requests

### Memory Usage
- ~1-2KB per cached configuration
- 1000 organizations = ~1-2MB memory
- Auto-cleanup after 5 minutes

### Best Practices

1. **Use cache clearing judiciously** - Only clear when config actually changes
2. **Preload for bulk operations** - Use `preloadOrgConfigs()` for batch processing
3. **Monitor cache stats** - Use `getCacheStats()` for observability
4. **Handle errors gracefully** - Use `getOrgConfigWithFallback()` for non-critical paths

## Cache Configuration

Default TTL: **5 minutes** (300,000ms)

To modify, edit this line in the service:
```typescript
const CACHE_TTL = 5 * 60 * 1000; // Change as needed
```

## Error Handling

```typescript
try {
  const config = await getOrgConfig(organizationId);
  // Use config
} catch (error) {
  console.error('Failed to load org config:', error);
  // Fallback to defaults or show error
}

// Or use the safe version
const config = await getOrgConfigWithFallback(organizationId, 'RETAILER');
```

## Integration with Middleware

```typescript
import { getOrgConfig } from './services/orgConfigLoader.service';

// Attach config to request object
export async function attachOrgConfig(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (req.user?.organizationId) {
    try {
      req.orgConfig = await getOrgConfig(req.user.organizationId);
    } catch (error) {
      console.error('Failed to load org config:', error);
    }
  }
  next();
}

// Use in routes
router.use(attachOrgConfig);

router.get('/dashboard', (req, res) => {
  const config = req.orgConfig; // Available on all routes
  res.json({ config });
});
```

## Logging

The service logs key operations:
- `[OrgConfigLoader] Cache hit` - Config retrieved from cache
- `[OrgConfigLoader] Loading config from DB` - Database query
- `[OrgConfigLoader] Cache expired` - Entry removed due to TTL
- `[OrgConfigLoader] Cached config` - New entry added to cache

## Testing

```typescript
import { getOrgConfig, clearAllOrgConfigCache } from './services/orgConfigLoader.service';

describe('OrgConfigLoader', () => {
  beforeEach(() => {
    clearAllOrgConfigCache(); // Clean slate for each test
  });
  
  it('should load and cache config', async () => {
    const config1 = await getOrgConfig('123');
    const config2 = await getOrgConfig('123'); // Should be cached
    
    expect(config1).toEqual(config2);
  });
});
```

## Troubleshooting

### Config not updating?
```typescript
// Clear cache after updates
clearOrgConfigCache(organizationId);
```

### Memory issues?
```typescript
// Clear all caches
clearAllOrgConfigCache();

// Or reduce TTL
const CACHE_TTL = 1 * 60 * 1000; // 1 minute
```

### Performance monitoring
```typescript
const stats = getCacheStats();
console.log('Cache efficiency:', stats.validEntries / stats.totalEntries);
```

