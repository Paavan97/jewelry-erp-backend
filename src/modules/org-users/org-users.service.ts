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
        createdAt: true,
      },
    });

    return user;
  },
};


