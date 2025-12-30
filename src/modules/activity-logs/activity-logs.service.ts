import prisma from '../../core/db';
import { AppError } from '../../core/errors';
import { UserRole } from '@prisma/client';

export interface ActivityLogFilters {
  userId?: string;
  module?: string;
  action?: string;
  role?: string;
  entityType?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const activityLogsService = {
  async getAllLogs(
    userRole: UserRole,
    organizationId: string | null,
    filters: ActivityLogFilters
  ) {
    // Build base filters (these are ANDed together by default)
    const baseFilters: any = {};

    /**
     * Helper to convert UUID or numeric string to BigInt
     */
    const convertToBigInt = (value: string | null | undefined): bigint | null => {
      if (!value) return null;
      // Check if it's a UUID (contains hyphens)
      if (value.includes('-')) {
        // UUID: Create a hash
        const numericPart = value.replace(/-/g, '').replace(/[^0-9]/g, '').substring(0, 15);
        if (numericPart) {
          return BigInt(numericPart || '0');
        }
        let hash = 0;
        for (let i = 0; i < value.length; i++) {
          const char = value.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash;
        }
        return BigInt(Math.abs(hash));
      } else {
        // Numeric string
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
    };

    // Tenant isolation: Non-SUPER_ADMIN users can only see their organization's logs
    if (userRole !== 'SUPER_ADMIN') {
      if (!organizationId) {
        throw new AppError('Organization ID is required', 400);
      }
      baseFilters.organizationId = convertToBigInt(organizationId);
    }

    // Apply filters
    if (filters.userId) {
      baseFilters.userId = convertToBigInt(filters.userId);
    }

    if (filters.module) {
      baseFilters.module = filters.module;
    }

    if (filters.action) {
      baseFilters.action = filters.action;
    }

    if (filters.role) {
      baseFilters.userRole = filters.role;
    }

    if (filters.entityType) {
      baseFilters.entityType = filters.entityType;
    }

    // Date range filters
    if (filters.startDate || filters.endDate) {
      baseFilters.createdAt = {};
      if (filters.startDate) {
        // Start of the day
        const startDate = new Date(filters.startDate);
        startDate.setHours(0, 0, 0, 0);
        baseFilters.createdAt.gte = startDate;
      }
      if (filters.endDate) {
        // End of the day (include the full day)
        const endDate = new Date(filters.endDate);
        endDate.setHours(23, 59, 59, 999);
        baseFilters.createdAt.lte = endDate;
      }
    }

    // Build final where clause
    // If we have search, we need to combine base filters with search using AND
    // Otherwise, just use base filters
    const where: any = filters.search
      ? {
          AND: [
            ...Object.entries(baseFilters).map(([key, value]) => ({ [key]: value })),
            {
              OR: [
                { userName: { contains: filters.search, mode: 'insensitive' } },
                { description: { contains: filters.search, mode: 'insensitive' } },
              ],
            },
          ],
        }
      : baseFilters;

    // Fetch logs with pagination support
    const logs = await prisma.activityLog.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      take: 1000, // Limit to prevent performance issues
    });

    // Debug logging (remove in production if needed)
    console.log(`[ActivityLogs] Fetched ${logs.length} logs for userRole: ${userRole}, organizationId: ${organizationId}`);

    // Convert BigInt fields to strings for JSON serialization
    return logs.map((log) => ({
      id: log.id.toString(),
      organizationId: log.organizationId ? log.organizationId.toString() : null,
      userId: log.userId ? log.userId.toString() : null,
      userName: log.userName,
      userRole: log.userRole,
      module: log.module,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId ? log.entityId.toString() : null,
      description: log.description,
      metadata: log.metadata,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      createdAt: log.createdAt,
    }));
  },
};


