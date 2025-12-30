import prisma from '../../core/db';
import { comparePassword, generateToken } from '../../core/auth';
import { AppError } from '../../core/errors';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const authService = {
  async login(data: z.infer<typeof loginSchema>) {
    const validatedData = loginSchema.parse(data);

    // Find user with organization
    const user = await prisma.user.findUnique({
      where: { email: validatedData.email },
      include: {
        organization: true,
      },
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Verify password
    const isPasswordValid = await comparePassword(validatedData.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    // Generate token with userId, orgId (nullable for SUPER_ADMIN), and role
    const token = generateToken({
      userId: user.id,
      orgId: user.orgId || undefined,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        orgId: user.orgId,
        organization: user.organization
          ? {
              id: user.organization.id,
              name: user.organization.name,
              businessType: user.organization.businessType,
            }
          : null,
        createdAt: user.createdAt,
      },
      token,
    };
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        organization: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgId: user.orgId,
      organization: user.organization
        ? {
            id: user.organization.id,
            name: user.organization.name,
            businessType: user.organization.businessType,
            createdAt: user.organization.createdAt,
          }
        : null,
      createdAt: user.createdAt,
    };
  },
};

