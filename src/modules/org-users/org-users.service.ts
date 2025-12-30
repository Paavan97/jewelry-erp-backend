import prisma from '../../core/db';
import { AppError } from '../../core/errors';
import { hashPassword } from '../../core/auth';
import { z } from 'zod';
import { UserRole } from '@prisma/client';

const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.nativeEnum(UserRole).refine(
    (role) => role !== UserRole.SUPER_ADMIN,
    'Cannot create SUPER_ADMIN users'
  ),
});

const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  name: z.string().min(1, 'Name is required').optional(),
  role: z.nativeEnum(UserRole).refine(
    (role) => role !== UserRole.SUPER_ADMIN,
    'Cannot assign SUPER_ADMIN role'
  ).optional(),
});

const updatePasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const orgUsersService = {
  async getAllUsers(orgId: string) {
    const users = await prisma.user.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        orgId: true,
        isActive: true,
        createdAt: true,
      },
    });

    return users;
  },

  async createUser(data: z.infer<typeof createUserSchema>, orgId: string) {
    const validatedData = createUserSchema.parse(data);

    // Check if user email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    // Hash password
    const passwordHash = await hashPassword(validatedData.password);

    // Create user linked to organization
    const user = await prisma.user.create({
      data: {
        orgId,
        name: validatedData.name,
        email: validatedData.email,
        passwordHash,
        role: validatedData.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        orgId: true,
        isActive: true,
        createdAt: true,
      },
    });

    return user;
  },

  async updateUser(id: string, data: z.infer<typeof updateUserSchema>, orgId: string) {
    const validatedData = updateUserSchema.parse(data);

    // Verify user belongs to organization
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (user.orgId !== orgId) {
      throw new AppError('User does not belong to your organization', 403);
    }

    // Check email uniqueness if email is being updated
    if (validatedData.email && validatedData.email !== user.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: validatedData.email },
      });

      if (existingUser) {
        throw new AppError('User with this email already exists', 409);
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: validatedData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        orgId: true,
        isActive: true,
        createdAt: true,
      },
    });

    return updated;
  },

  async toggleUserStatus(id: string, isActive: boolean, orgId: string) {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (user.orgId !== orgId) {
      throw new AppError('User does not belong to your organization', 403);
    }

    // Prevent deactivating SUPER_ADMIN
    if (!isActive && user.role === UserRole.SUPER_ADMIN) {
      throw new AppError('Cannot deactivate SUPER_ADMIN', 403);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    return updated;
  },

  async resetUserPassword(id: string, data: z.infer<typeof updatePasswordSchema>, orgId: string) {
    const validatedData = updatePasswordSchema.parse(data);

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (user.orgId !== orgId) {
      throw new AppError('User does not belong to your organization', 403);
    }

    const passwordHash = await hashPassword(validatedData.password);

    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    return {
      id: user.id,
      message: 'Password reset successfully',
    };
  },
};


