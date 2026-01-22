import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient, IDMStatus, Role } from '@prisma/client';

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/simpotdes?schema=public";
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Helper function to get random IDM Status
function getRandomIdmStatus(): IDMStatus {
  const statuses: IDMStatus[] = [
    IDMStatus.SANGAT_TERTINGGAL,
    IDMStatus.TERTINGGAL,
    IDMStatus.BERKEMBANG,
    IDMStatus.MAJU,
    IDMStatus.MANDIRI,
  ];
  return statuses[Math.floor(Math.random() * statuses.length)];
}

// Helper function to get IDM score based on status
function getIdmScore(status: IDMStatus): number {
  switch (status) {
    case IDMStatus.SANGAT_TERTINGGAL:
      return Math.random() * 0.2 + 0.3; // 0.3-0.5
    case IDMStatus.TERTINGGAL:
      return Math.random() * 0.1 + 0.5; // 0.5-0.6
    case IDMStatus.BERKEMBANG:
      return Math.random() * 0.1 + 0.6; // 0.6-0.7
    case IDMStatus.MAJU:
      return Math.random() * 0.1 + 0.7; // 0.7-0.8
    case IDMStatus.MANDIRI:
      return Math.random() * 0.2 + 0.8; // 0.8-1.0
    default:
      return 0.6;
  }
}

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
      // In real app, hash this! For dev, simple string or pre-hashed
      password: 'admin-password-123', 
    },
  });
  console.log(`👤 Admin created: ${admin.email}`);

  // 2. Update all existing villages with random IDM Status
  const villages = await prisma.village.findMany();
  
  console.log(`🔄 Updating ${villages.length} villages with random IDM Status...`);
  
  for (const village of villages) {
    const newStatus = getRandomIdmStatus();
    const newScore = getIdmScore(newStatus);
    
    await prisma.village.update({
      where: { id: village.id },
      data: {
        idmStatus: newStatus,
        idmScore: parseFloat(newScore.toFixed(2)),
      },
    });
    
    console.log(`  ✓ ${village.name}: ${newStatus} (score: ${newScore.toFixed(2)})`);
  }

  console.log('✅ Seeding completed.');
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
