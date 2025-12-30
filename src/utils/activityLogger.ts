import prisma from '../core/db';

export interface LogActivityParams {
  organizationId?: string | number | bigint | null;
  userId?: string | number | bigint | null;
  userName: string;
  userRole: string;
  module: string;
  action: string;
  entityType?: string | null;
  entityId?: string | number | bigint | null;
  description?: string | null;
  metadata?: any;
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * Logs an activity to the activity_logs table.
 * This function never throws errors - it only logs them to prevent app crashes.
 * 
 * @param params - Activity log parameters
 */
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
    } else {
      // Numeric string - convert directly
      try {
        return BigInt(value);
      } catch {
        // If conversion fails, hash it
        let hash = 0;
        for (let i = 0; i < value.length; i++) {
          const char = value.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash;
        }
        return BigInt(Math.abs(hash));
      }
    }
  }
  
  return null;
}

export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    // Convert string/number IDs to BigInt for Prisma
    // Handle UUIDs by hashing them to numeric values
    const organizationId = convertToBigInt(params.organizationId);
    const userId = convertToBigInt(params.userId);
    const entityId = convertToBigInt(params.entityId);

    // Handle metadata: Prisma Json type accepts objects/arrays directly
    let metadataValue: any = null;
    if (params.metadata !== null && params.metadata !== undefined) {
      try {
        if (typeof params.metadata === 'string') {
          // If already a string, parse it to validate it's valid JSON
          metadataValue = JSON.parse(params.metadata);
        } else {
          // If it's an object/array, use it directly (Prisma Json type accepts objects)
          metadataValue = params.metadata;
        }
      } catch (error) {
        // If metadata is invalid, log error but don't crash
        console.error('Invalid metadata format, skipping metadata:', error);
        metadataValue = null;
      }
    }

    await prisma.activityLog.create({
      data: {
        organizationId,
        userId,
        userName: params.userName,
        userRole: params.userRole as any, // Cast to any to handle enum types
        module: params.module,
        action: params.action,
        entityType: params.entityType || null,
        entityId,
        description: params.description || null,
        metadata: metadataValue, // Prisma Json type accepts objects directly
        ipAddress: params.ip || null,
        userAgent: params.userAgent || null,
      },
    });
    
    // Debug logging (remove in production if needed)
    console.log(`[ActivityLogger] Successfully logged activity: ${params.module}.${params.action} by ${params.userName}`);
  } catch (error) {
    // Never crash the app - only log the error
    console.error('Failed to log activity:', error);
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        params: {
          module: params.module,
          action: params.action,
          userName: params.userName,
        },
      });
    }
  }
}

