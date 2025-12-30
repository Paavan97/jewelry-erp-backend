import prisma from '../../core/db';
import { comparePassword, generateToken } from '../../core/auth';
import { AppError } from '../../core/errors';
import { z } from 'zod';
import { logActivity } from '../../utils/activityLogger';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const authService = {
  async login(data: z.infer<typeof loginSchema>, ip?: string, userAgent?: string) {
    const validatedData = loginSchema.parse(data);

    // Find user with organization
    const user = await prisma.user.findUnique({
      where: { email: validatedData.email },
      include: {
        organization: true,
      },
    });

    if (!user) {
      // Log failed login attempt
      await logActivity({
        organizationId: null,
        userId: null,
        userName: validatedData.email,
        userRole: 'UNKNOWN',
        module: 'auth',
        action: 'LOGIN_FAILED',
        entityType: null,
        entityId: null,
        description: `Login failed for email: ${validatedData.email}`,
        metadata: null,
        ip: ip || null,
        userAgent: userAgent || null,
      });
      throw new AppError('Invalid email or password', 401);
    }

    // Check if user is active (handle null/undefined for existing users)
    if (user.isActive === false) {
      // Log failed login attempt (account deactivated)
      await logActivity({
        organizationId: user.orgId ? user.orgId.toString() : null,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        module: 'auth',
        action: 'LOGIN_FAILED',
        entityType: null,
        entityId: null,
        description: `Login failed for email: ${validatedData.email} - Account deactivated`,
        metadata: null,
        ip: ip || null,
        userAgent: userAgent || null,
      });
      throw new AppError('Account is deactivated', 403);
    }

    // Check if organization is active (if user belongs to one)
    if (user.organization && !user.organization.isActive) {
      // Log failed login attempt (organization deactivated)
      await logActivity({
        organizationId: user.orgId ? user.orgId.toString() : null,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        module: 'auth',
        action: 'LOGIN_FAILED',
        entityType: null,
        entityId: null,
        description: `Login failed for email: ${validatedData.email} - Organization deactivated`,
        metadata: null,
        ip: ip || null,
        userAgent: userAgent || null,
      });
      throw new AppError('Organization is deactivated', 403);
    }

    // Verify password
    const isPasswordValid = await comparePassword(validatedData.password, user.passwordHash);

    if (!isPasswordValid) {
      // Log failed login attempt (wrong password)
      await logActivity({
        organizationId: user.orgId ? user.orgId.toString() : null,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        module: 'auth',
        action: 'LOGIN_FAILED',
        entityType: null,
        entityId: null,
        description: `Login failed for email: ${validatedData.email}`,
        metadata: null,
        ip: ip || null,
        userAgent: userAgent || null,
      });
      throw new AppError('Invalid email or password', 401);
    }

    // Generate token with userId, orgId (nullable for SUPER_ADMIN), and role
    // Convert BigInt orgId to string for JWT payload
    const token = generateToken({
      userId: user.id,
      orgId: user.orgId ? user.orgId.toString() : undefined,
      role: user.role,
    });

    // Log successful login
    await logActivity({
      organizationId: user.orgId ? user.orgId.toString() : null,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      module: 'auth',
      action: 'LOGIN_SUCCESS',
      entityType: null,
      entityId: null,
      description: 'User logged in',
      metadata: null,
      ip: ip || null,
      userAgent: userAgent || null,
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

