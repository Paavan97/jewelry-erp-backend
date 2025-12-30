# Organization Configuration Endpoint

## Overview

This endpoint provides the merged effective configuration for the authenticated user's organization.

## Endpoint Details

- **URL:** `/api/org/config`
- **Method:** `GET`
- **Authentication:** Required
- **Authorization:** Any authenticated user
- **Activity Logging:** Yes (logs every access)

## Request

### Headers
```http
Authorization: Bearer <jwt_token>
```

### URL Parameters
None

### Query Parameters
None

### Request Body
None

## Response

### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "modules": {
      "sales": { "enabled": true },
      "purchase": { "enabled": true },
      "stock": { "enabled": true },
      "manufacturing": { "enabled": false },
      "accounting": { "enabled": true }
    },
    "pricing": {
      "allowGrossWeight": true,
      "allowNetWeight": true,
      "allowStonePrice": true,
      "allowMakingCharges": true,
      "taxMode": "include"
    },
    "itemFields": {
      "showPurity": true,
      "showHallmark": true,
      "showStoneDetails": true,
      "showCertificate": false
    },
    "documents": {
      "invoiceTemplates": ["default", "retail"],
      "barcodeTemplates": ["default", "barcode"]
    },
    "reports": {
      "allowCustomReports": true
    },
    "workflows": {
      "requireApprovalForPurchase": false,
      "requireApprovalForManufacturing": false
    },
    "permissions": {
      "userRoles": ["admin", "staff", "auditor"]
    }
  }
}
```

### Error Responses

#### 401 Unauthorized
```json
{
  "success": false,
  "error": "No token provided"
}
```

#### 403 Forbidden
```json
{
  "success": false,
  "error": "User does not belong to an organization"
}
```

#### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Failed to load organization configuration"
}
```

## Behavior

### Configuration Resolution

The endpoint follows this flow:

1. **Authentication Check** - Validates JWT token
2. **Organization ID Extraction** - Gets `organizationId` from authenticated user
3. **Config Loading** - Loads configuration using `getOrgConfig()` service
   - Checks cache first (5-minute TTL)
   - If not cached, loads from database
   - Merges with business type defaults
   - Caches the result
4. **Activity Logging** - Logs the access with:
   - Module: `organization`
   - Action: `VIEW_CONFIG`
   - Entity Type: `ORGANIZATION_CONFIG`
5. **Response** - Returns the effective merged configuration

### Caching

- **Cache Location:** In-memory
- **Cache TTL:** 5 minutes
- **Cache Key:** Organization ID
- **Performance:** ~100-500x faster for cached requests

First request: 10-50ms (database query)
Subsequent requests (< 5min): ~0.1ms (memory cache)

### Activity Logging

Every access to this endpoint is logged in the `activity_logs` table with:

```javascript
{
  organizationId: "user's org ID",
  userId: "user ID",
  userName: "user name",
  userRole: "user role",
  module: "organization",
  action: "VIEW_CONFIG",
  entityType: "ORGANIZATION_CONFIG",
  entityId: "organization ID",
  description: "Viewed organization configuration",
  metadata: null,
  ip: "request IP",
  userAgent: "request user agent"
}
```

## Frontend Integration

### JavaScript/Fetch

```javascript
async function getOrgConfig() {
  const response = await fetch('/api/org/config', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch organization config');
  }

  const data = await response.json();
  return data.data; // The config object
}

// Usage
const config = await getOrgConfig();
console.log(config.modules.manufacturing.enabled);
```

### Axios

```javascript
import axios from 'axios';

async function getOrgConfig() {
  const response = await axios.get('/api/org/config', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  return response.data.data; // The config object
}

// Usage with React Query
import { useQuery } from '@tanstack/react-query';

function useOrgConfig() {
  return useQuery({
    queryKey: ['orgConfig'],
    queryFn: getOrgConfig,
    staleTime: 5 * 60 * 1000, // 5 minutes (matches backend cache)
  });
}
```

### TypeScript Interface

```typescript
interface OrgConfig {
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
    taxMode: 'include' | 'exclude';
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

async function getOrgConfig(): Promise<OrgConfig> {
  const response = await fetch('/api/org/config', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();
  return data.data;
}
```

## Use Cases

### 1. Feature Toggles

```javascript
const config = await getOrgConfig();

// Show/hide manufacturing menu
if (config.modules.manufacturing.enabled) {
  showManufacturingMenu();
}

// Show/hide certificate field
if (config.itemFields.showCertificate) {
  showCertificateField();
}
```

### 2. Conditional Rendering

```jsx
import { useOrgConfig } from './hooks/useOrgConfig';

function Navigation() {
  const { data: config, isLoading } = useOrgConfig();

  if (isLoading) return <Spinner />;

  return (
    <nav>
      {config.modules.sales.enabled && <MenuItem to="/sales">Sales</MenuItem>}
      {config.modules.purchase.enabled && <MenuItem to="/purchase">Purchase</MenuItem>}
      {config.modules.manufacturing.enabled && <MenuItem to="/manufacturing">Manufacturing</MenuItem>}
    </nav>
  );
}
```

### 3. Pricing Form Configuration

```jsx
function PricingForm() {
  const { data: config } = useOrgConfig();

  return (
    <form>
      {config.pricing.allowGrossWeight && (
        <input name="grossWeight" label="Gross Weight" />
      )}
      {config.pricing.allowNetWeight && (
        <input name="netWeight" label="Net Weight" />
      )}
      {config.pricing.allowStonePrice && (
        <input name="stonePrice" label="Stone Price" />
      )}
      {config.pricing.allowMakingCharges && (
        <input name="makingCharges" label="Making Charges" />
      )}
      
      <TaxDisplay mode={config.pricing.taxMode} />
    </form>
  );
}
```

### 4. Workflow Indicators

```jsx
function PurchaseOrderForm() {
  const { data: config } = useOrgConfig();

  return (
    <div>
      <h2>Create Purchase Order</h2>
      
      {config.workflows.requireApprovalForPurchase && (
        <Alert type="info">
          This purchase order will be sent for approval after creation.
        </Alert>
      )}
      
      {/* Form fields */}
    </div>
  );
}
```

## Security

### Authentication
- JWT token required in Authorization header
- Token must be valid and not expired
- User must be active

### Authorization
- Any authenticated user can access their organization's config
- SUPER_ADMIN users must belong to an organization (orgId must exist)
- Tenant isolation is enforced automatically

### Data Privacy
- Users can only see their own organization's configuration
- Configuration contains no sensitive data (passwords, secrets, etc.)
- Activity logging tracks all access

## Performance Optimization

### Backend Caching
- First request: ~10-50ms
- Cached requests: ~0.1ms
- Cache automatically cleared after 5 minutes
- Cache can be manually cleared after config updates

### Frontend Caching
Recommended React Query configuration:

```javascript
{
  queryKey: ['orgConfig'],
  queryFn: getOrgConfig,
  staleTime: 5 * 60 * 1000, // 5 minutes (matches backend)
  cacheTime: 10 * 60 * 1000, // 10 minutes
  refetchOnWindowFocus: false, // Don't refetch on tab focus
  refetchOnReconnect: false, // Don't refetch on reconnect
}
```

## Testing

### cURL Examples

**Get Config:**
```bash
curl -X GET http://localhost:5000/api/org/config \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**With jq (pretty print):**
```bash
curl -X GET http://localhost:5000/api/org/config \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq
```

### Postman

1. **Method:** GET
2. **URL:** `{{baseUrl}}/api/org/config`
3. **Headers:**
   - `Authorization`: `Bearer {{token}}`
4. **Tests:**
```javascript
pm.test("Status is 200", function() {
    pm.response.to.have.status(200);
});

pm.test("Response has config data", function() {
    const response = pm.response.json();
    pm.expect(response.success).to.be.true;
    pm.expect(response.data).to.have.property('modules');
    pm.expect(response.data).to.have.property('pricing');
});
```

## Troubleshooting

### Issue: Getting 401 Unauthorized
**Solution:** Check that:
- JWT token is included in Authorization header
- Token format is `Bearer <token>`
- Token is not expired
- Token is valid

### Issue: Getting 403 Forbidden  
**Solution:** Check that:
- User belongs to an organization (has orgId)
- User account is active
- Organization is active

### Issue: Config not updating after changes
**Solution:** 
- Backend cache has 5-minute TTL
- Manual cache clear: Use orgConfigLoader service
- Wait 5 minutes for automatic cache expiry
- Frontend: Invalidate React Query cache

### Issue: Performance seems slow
**Solution:**
- First request is expected to be slower (10-50ms)
- Subsequent requests should be fast (~0.1ms)
- Check cache stats using backend monitoring
- Verify frontend caching is configured

## Related Documentation

- [Organization Config Loader Service](../../services/orgConfigLoader.README.md)
- [Default Organization Configs](../../config/README.md)
- [Activity Logging](../../utils/activityLogger.ts)
- [Authentication Middleware](../../middleware/authMiddleware.ts)

## Changelog

### Version 1.0.0 (2025-01-30)
- Initial implementation
- Added authentication requirement
- Added activity logging
- Added caching (5-minute TTL)
- Integrated with orgConfigLoader service

