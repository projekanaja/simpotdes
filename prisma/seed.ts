import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient, Role } from '@prisma/client';

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/simpotdes?schema=public";
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting seed...');

  // 1. Create Admin User
  const adminEmail = 'admin@simpotdes.ntb.prov.go.id';
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Admin SIMPOTDES',
      role: Role.ADMIN,
      password: 'admin-password-123', 
    },
  });
  console.log(`👤 Admin created: ${admin.email}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
