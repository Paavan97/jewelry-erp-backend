import prisma from '../../core/db';
import { AppError } from '../../core/errors';
import { z } from 'zod';
import { BusinessType } from '@prisma/client';

const createOrgSchema = z.object({
  name: z.string().min(1, 'Organization name is required'),
  businessType: z.nativeEnum(BusinessType),
});

const updateOrgSchema = z.object({
  name: z.string().min(1, 'Organization name is required').optional(),
  businessType: z.nativeEnum(BusinessType).optional(),
});

export const orgService = {
  async create(data: z.infer<typeof createOrgSchema>, orgId?: string) {
    const validatedData = createOrgSchema.parse(data);

    const organization = await prisma.organization.create({
      data: validatedData,
    });

    return organization;
  },

  async getAll(orgId: string) {
    // Enforce org-scoped query - users can only see their own organization
    const organizations = await prisma.organization.findMany({
      where: { id: orgId },
      orderBy: { createdAt: 'desc' },
    });
    return organizations;
  },

  async getById(id: string, orgId: string) {
    // Enforce org-scoped query
    const organization = await prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new AppError('Organization not found', 404);
    }

    // Verify the organization belongs to the user's org
    if (organization.id !== orgId) {
      throw new AppError('Access denied: Organization not found', 403);
    }

    return organization;
  },

  async update(id: string, data: z.infer<typeof updateOrgSchema>, orgId: string) {
    const validatedData = updateOrgSchema.parse(data);

    // Enforce org-scoped query - verify organization exists and belongs to user's org
    const existingOrg = await prisma.organization.findUnique({
      where: { id },
    });

    if (!existingOrg) {
      throw new AppError('Organization not found', 404);
    }

    // Verify the organization belongs to the user's org
    if (existingOrg.id !== orgId) {
      throw new AppError('Access denied: Organization not found', 403);
    }

    const organization = await prisma.organization.update({
      where: { id },
      data: validatedData,
    });

    return organization;
  },

  async delete(id: string, orgId: string) {
    // Enforce org-scoped query
    const organization = await prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new AppError('Organization not found', 404);
    }

    // Verify the organization belongs to the user's org
    if (organization.id !== orgId) {
      throw new AppError('Access denied: Organization not found', 403);
    }

    await prisma.organization.delete({
      where: { id },
    });

    return { message: 'Organization deleted successfully' };
  },
};

