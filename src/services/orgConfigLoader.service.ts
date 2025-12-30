/**
 * Organization Configuration Loader Service
 * 
 * This service:
 * - Loads organization config from database
 * - Merges it with business type defaults
 * - Returns the final effective configuration
 * - Caches results in memory for performance
 */

import prisma from '../core/db';
import {
  OrgConfig,
  getConfigByBusinessType,
} from '../config/defaultOrgConfig';

/**
 * Cache for organization configurations
 * Key: organizationId (string)
 * Value: { config: OrgConfig, timestamp: number }
 */
const configCache = new Map<string, { config: OrgConfig; timestamp: number }>();

/**
 * Cache TTL in milliseconds (5 minutes)
 */
const CACHE_TTL = 5 * 60 * 1000;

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

/**
 * Deep merge two objects
 * Arrays are replaced, not merged
 * 
 * @param target - Target object
 * @param source - Source object to merge
 * @returns Merged object
 */
export function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result = { ...target };

  for (const key in source) {
    if (source.hasOwnProperty(key)) {
      const sourceValue = source[key];
      const targetValue = result[key];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        // Recursively merge objects
        result[key] = deepMerge(targetValue as any, sourceValue as any);
      } else {
        // Replace value (including arrays)
        result[key] = sourceValue as any;
      }
    }
  }

  return result;
}

/**
 * Clear cache entry for a specific organization
 * 
 * @param organizationId - Organization ID
 */
export function clearOrgConfigCache(organizationId: string | bigint): void {
  const orgIdStr = organizationId.toString();
  configCache.delete(orgIdStr);
  console.log(`[OrgConfigLoader] Cache cleared for organization: ${orgIdStr}`);
}

/**
 * Clear all cached configurations
 */
export function clearAllOrgConfigCache(): void {
  const size = configCache.size;
  configCache.clear();
  console.log(`[OrgConfigLoader] All cache cleared. Removed ${size} entries.`);
}

/**
 * Get cached configuration if valid
 * 
 * @param organizationId - Organization ID
 * @returns Cached config or null if expired/not found
 */
function getCachedConfig(organizationId: string): OrgConfig | null {
  const cached = configCache.get(organizationId);

  if (!cached) {
    return null;
  }

  const now = Date.now();
  const age = now - cached.timestamp;

  if (age > CACHE_TTL) {
    // Cache expired
    configCache.delete(organizationId);
    console.log(`[OrgConfigLoader] Cache expired for organization: ${organizationId}`);
    return null;
  }

  console.log(`[OrgConfigLoader] Cache hit for organization: ${organizationId}`);
  return cached.config;
}

/**
 * Set configuration in cache
 * 
 * @param organizationId - Organization ID
 * @param config - Configuration to cache
 */
function setCachedConfig(organizationId: string, config: OrgConfig): void {
  configCache.set(organizationId, {
    config,
    timestamp: Date.now(),
  });
  console.log(`[OrgConfigLoader] Cached config for organization: ${organizationId}`);
}

/**
 * Get organization configuration
 * 
 * This function:
 * 1. Checks cache first
 * 2. Loads from database if not cached
 * 3. Merges with business type defaults
 * 4. Caches the result
 * 5. Returns the final effective configuration
 * 
 * @param organizationId - Organization ID (can be string or bigint)
 * @returns Effective organization configuration
 * @throws Error if organization not found
 */
export async function getOrgConfig(
  organizationId: string | bigint
): Promise<OrgConfig> {
  const orgIdStr = organizationId.toString();

  // Check cache first
  const cachedConfig = getCachedConfig(orgIdStr);
  if (cachedConfig) {
    return cachedConfig;
  }

  // Load from database
  console.log(`[OrgConfigLoader] Loading config from DB for organization: ${orgIdStr}`);

  // Convert organizationId to BigInt (handles UUID strings)
  const orgIdBigInt = convertToBigInt(organizationId);
  if (!orgIdBigInt) {
    throw new Error(`Invalid organization ID: ${orgIdStr}`);
  }

  let orgConfig = await prisma.organizationConfig.findUnique({
    where: {
      organizationId: orgIdBigInt,
    },
  });

  // If config doesn't exist, try to find the organization and create default config
  if (!orgConfig) {
    console.log(`[OrgConfigLoader] Config not found, attempting to find organization and create default config...`);
    
    // Try to find the organization by its UUID (use original string value)
    const orgIdForLookup = typeof organizationId === 'string' ? organizationId : orgIdStr;
    const organization = await prisma.organization.findUnique({
      where: { id: orgIdForLookup },
    });

    if (organization) {
      // Create default config for this organization
      const defaultConfig = getConfigByBusinessType(organization.businessType);
      orgConfig = await prisma.organizationConfig.create({
        data: {
          organizationId: orgIdBigInt,
          businessType: organization.businessType,
          config: defaultConfig as any,
        },
      });
      console.log(`[OrgConfigLoader] Created default config for organization: ${orgIdStr}`);
    } else {
      throw new Error(`Organization configuration not found for ID: ${orgIdStr} and organization does not exist`);
    }
  }

  // Get default config for business type
  const defaultConfig = getConfigByBusinessType(orgConfig.businessType);

  // Deep merge: default config + custom config
  const customConfig = orgConfig.config as Partial<OrgConfig>;
  const effectiveConfig = deepMerge(defaultConfig, customConfig);

  // Cache the result
  setCachedConfig(orgIdStr, effectiveConfig);

  console.log(`[OrgConfigLoader] Config loaded and cached for organization: ${orgIdStr}`);

  return effectiveConfig;
}

/**
 * Get organization configuration with fallback to defaults
 * Returns default config if organization config not found
 * 
 * @param organizationId - Organization ID
 * @param businessType - Fallback business type if org config not found
 * @returns Effective organization configuration
 */
export async function getOrgConfigWithFallback(
  organizationId: string | bigint,
  businessType: string = 'RETAILER'
): Promise<OrgConfig> {
  try {
    return await getOrgConfig(organizationId);
  } catch (error) {
    console.warn(
      `[OrgConfigLoader] Failed to load config for org ${organizationId}, using defaults:`,
      error
    );
    return getConfigByBusinessType(businessType);
  }
}

/**
 * Preload configurations for multiple organizations
 * Useful for warming up cache
 * 
 * @param organizationIds - Array of organization IDs
 */
export async function preloadOrgConfigs(
  organizationIds: (string | bigint)[]
): Promise<void> {
  console.log(
    `[OrgConfigLoader] Preloading ${organizationIds.length} organization configs...`
  );

  const promises = organizationIds.map((id) =>
    getOrgConfig(id).catch((error) => {
      console.error(`[OrgConfigLoader] Failed to preload config for org ${id}:`, error);
    })
  );

  await Promise.all(promises);

  console.log(`[OrgConfigLoader] Preload complete. Cache size: ${configCache.size}`);
}

/**
 * Get cache statistics
 * 
 * @returns Cache statistics
 */
export function getCacheStats() {
  const now = Date.now();
  let validEntries = 0;
  let expiredEntries = 0;

  for (const [, value] of configCache.entries()) {
    const age = now - value.timestamp;
    if (age > CACHE_TTL) {
      expiredEntries++;
    } else {
      validEntries++;
    }
  }

  return {
    totalEntries: configCache.size,
    validEntries,
    expiredEntries,
    cacheTTL: CACHE_TTL,
  };
}

/**
 * Check if a specific module is enabled for an organization
 * 
 * @param organizationId - Organization ID
 * @param moduleName - Module name (e.g., 'manufacturing', 'sales')
 * @returns True if module is enabled
 */
export async function isModuleEnabled(
  organizationId: string | bigint,
  moduleName: keyof OrgConfig['modules']
): Promise<boolean> {
  try {
    const config = await getOrgConfig(organizationId);
    return config.modules[moduleName]?.enabled || false;
  } catch (error) {
    console.error(
      `[OrgConfigLoader] Error checking module ${moduleName} for org ${organizationId}:`,
      error
    );
    return false;
  }
}

/**
 * Check if a specific feature is enabled
 * 
 * @param organizationId - Organization ID
 * @param path - Dot-notation path to feature (e.g., 'pricing.allowGrossWeight')
 * @returns Feature value or false if not found
 */
export async function isFeatureEnabled(
  organizationId: string | bigint,
  path: string
): Promise<boolean> {
  try {
    const config = await getOrgConfig(organizationId);
    const keys = path.split('.');
    let value: any = config;

    for (const key of keys) {
      value = value[key];
      if (value === undefined) {
        return false;
      }
    }

    return Boolean(value);
  } catch (error) {
    console.error(
      `[OrgConfigLoader] Error checking feature ${path} for org ${organizationId}:`,
      error
    );
    return false;
  }
}

/**
 * Get specific config section
 * 
 * @param organizationId - Organization ID
 * @param section - Config section name (e.g., 'modules', 'pricing')
 * @returns Config section
 */
export async function getConfigSection<K extends keyof OrgConfig>(
  organizationId: string | bigint,
  section: K
): Promise<OrgConfig[K]> {
  const config = await getOrgConfig(organizationId);
  return config[section];
}

// Export default object with all functions
export default {
  getOrgConfig,
  getOrgConfigWithFallback,
  clearOrgConfigCache,
  clearAllOrgConfigCache,
  preloadOrgConfigs,
  getCacheStats,
  isModuleEnabled,
  isFeatureEnabled,
  getConfigSection,
  deepMerge,
  convertToBigInt,
};

