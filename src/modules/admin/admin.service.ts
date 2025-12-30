import prisma from '../../core/db';
import { AppError } from '../../core/errors';
import { hashPassword } from '../../core/auth';
import { z } from 'zod';
import { UserRole, BusinessType } from '@prisma/client';

const createOrgSchema = z.object({
  name: z.string().min(1, 'Organization name is required'),
  industry: z.string().default('jewelry'),
  isActive: z.boolean().default(true),
  businessType: z.nativeEnum(BusinessType),
  adminEmail: z.string().email('Invalid admin email'),
  adminName: z.string().min(1, 'Admin name is required'),
  adminPassword: z.string().min(6, 'Password must be at least 6 characters'),
});

const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.nativeEnum(UserRole),
  orgId: z.string().min(1, 'Organization ID is required'),
});

export const adminService = {
  async getAllOrganizations() {
    const organizations = await prisma.organization.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });

    return organizations.map((org) => ({
      id: org.id,
      name: org.name,
      industry: org.industry,
      isActive: org.isActive,
      businessType: org.businessType,
      createdAt: org.createdAt,
      userCount: org._count.users,
    }));
  },

  async createOrganization(data: z.infer<typeof createOrgSchema>) {
    const validatedData = createOrgSchema.parse(data);

    // Use transaction to create org and admin user together
    return await prisma.$transaction(async (tx) => {
      // Check if organization name already exists
      const existingOrg = await tx.organization.findFirst({
        where: { name: validatedData.name },
      });

      if (existingOrg) {
        throw new AppError('Organization with this name already exists', 409);
      }

      // Check if admin email already exists
      const existingUser = await tx.user.findUnique({
        where: { email: validatedData.adminEmail },
      });

      if (existingUser) {
        throw new AppError('User with this email already exists', 409);
      }

      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: validatedData.name,
          industry: validatedData.industry,
          isActive: validatedData.isActive,
          businessType: validatedData.businessType,
        },
      });

      // Hash password for admin user
      const passwordHash = await hashPassword(validatedData.adminPassword);

      // Create admin user
      const adminUser = await tx.user.create({
        data: {
          orgId: organization.id,
          name: validatedData.adminName,
          email: validatedData.adminEmail,
          passwordHash,
          role: UserRole.ORG_ADMIN,
        },
      });

      return {
        organization: {
          id: organization.id,
          name: organization.name,
          industry: organization.industry,
          isActive: organization.isActive,
          businessType: organization.businessType,
          createdAt: organization.createdAt,
        },
        adminUser: {
          id: adminUser.id,
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role,
          orgId: adminUser.orgId,
        },
      };
    });
  },

  async getAllUsers() {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      orgId: user.orgId,
      organization: user.organization
        ? {
            id: user.organization.id,
            name: user.organization.name,
          }
        : null,
      createdAt: user.createdAt,
    }));
  },

  async createUser(data: z.infer<typeof createUserSchema>) {
    const validatedData = createUserSchema.parse(data);

    // Check if user email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    // Verify organization exists
    const organization = await prisma.organization.findUnique({
      where: { id: validatedData.orgId },
    });

    if (!organization) {
      throw new AppError('Organization not found', 404);
    }

    // Hash password
    const passwordHash = await hashPassword(validatedData.password);

    // Create user
    const user = await prisma.user.create({
      data: {
        orgId: validatedData.orgId,
        name: validatedData.name,
        email: validatedData.email,
        passwordHash,
        role: validatedData.role,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      orgId: user.orgId,
      organization: user.organization
        ? {
            id: user.organization.id,
            name: user.organization.name,
          }
        : null,
      createdAt: user.createdAt,
    };
  },
};


