import { PrismaClient, BusinessType, UserRole } from '@prisma/client';
import { hashPassword } from '../src/core/auth';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create SUPER_ADMIN user (no organization for SUPER_ADMIN)
  const defaultPassword = 'admin123'; // Change this in production!
  const passwordHash = await hashPassword(defaultPassword);

  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      orgId: null, // SUPER_ADMIN doesn't belong to any organization
      name: 'Super Admin',
      email: 'admin@example.com',
      passwordHash,
      role: UserRole.SUPER_ADMIN,
    },
  });

  console.log('✅ Created SUPER_ADMIN user:', superAdmin.email);
  console.log('⚠️  Default password: admin123 (Please change this!)');
  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

