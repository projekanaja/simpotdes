import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient, IDMStatus, Role } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/simpotdes?schema=public";
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Load poor villages from miskin.csv
// Returns a Set with format: "KABUPATEN|KECAMATAN|DESA" for exact matching
function loadPoorVillages(): Set<string> {
  const poorVillages = new Set<string>();
  const csvPath = path.join(__dirname, '..', 'data', 'miskin.csv');
  
  if (!fs.existsSync(csvPath)) {
    console.warn('⚠️  miskin.csv not found, skipping poor villages data');
    return poorVillages;
  }
  
  const content = fs.readFileSync(csvPath, 'utf-8');
  const lines = content.split('\n').slice(1); // Skip header
  
  for (const line of lines) {
    if (!line.trim()) continue;
    
    const parts = line.split('\t');
    if (parts.length >= 5) {
      const kabupaten = normalizeString(parts[2]); // KAB/KOTA
      const kecamatan = normalizeString(parts[3]); // KECAMATAN
      const desa = normalizeString(parts[4]);      // NAMA DESA
      
      if (desa) {
        // Store with kabupaten+kecamatan+desa for exact match
        const key = `${kabupaten}|${kecamatan}|${desa}`;
        poorVillages.add(key);
        
        // Also store desa name only for fallback matching
        poorVillages.add(`DESA|${desa}`);
      }
    }
  }
  
  console.log(`📋 Loaded ${poorVillages.size} entries from miskin.csv`);
  return poorVillages;
}

// Normalize string for comparison
function normalizeString(str: string): string {
  return str
    .toUpperCase()
    .trim()
    .replace(/\s+/g, ' ')           // Multiple spaces to single
    .replace(/KAB\.\s*/g, '')       // Remove "KAB. "
    .replace(/KOTA\s*/g, '')        // Remove "KOTA "
    .replace(/KABUPATEN\s*/g, '');  // Remove "KABUPATEN "
}

// Check if village is in poor list
function isPoorVillage(
  poorVillages: Set<string>,
  regencyName: string,
  districtName: string,
  villageName: string
): boolean {
  const kabupaten = normalizeString(regencyName);
  const kecamatan = normalizeString(districtName);
  const desa = normalizeString(villageName);
  
  // Try exact match first (kabupaten + kecamatan + desa)
  const exactKey = `${kabupaten}|${kecamatan}|${desa}`;
  if (poorVillages.has(exactKey)) {
    return true;
  }
  
  // Fallback: match by desa name only
  const desaKey = `DESA|${desa}`;
  if (poorVillages.has(desaKey)) {
    return true;
  }
  
  return false;
}

// Helper function to get IDM score based on status
function getIdmScore(status: IDMStatus): number {
  switch (status) {
    case IDMStatus.SANGAT_TERTINGGAL:
      return Math.random() * 0.15 + 0.35; // 0.35-0.50
    case IDMStatus.TERTINGGAL:
      return Math.random() * 0.1 + 0.5; // 0.5-0.6
    case IDMStatus.BERKEMBANG:
      return Math.random() * 0.1 + 0.6; // 0.6-0.7
    case IDMStatus.MAJU:
      return Math.random() * 0.1 + 0.75; // 0.75-0.85
    case IDMStatus.MANDIRI:
      return Math.random() * 0.15 + 0.85; // 0.85-1.0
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

  // 2. Load poor villages data
  const poorVillages = loadPoorVillages();

  // 3. Update all existing villages with IDM Status based on miskin.csv
  const villages = await prisma.village.findMany();
  
  console.log(`🔄 Updating ${villages.length} villages with IDM Status...`);
  
  let poorCount = 0;
  let prosperousCount = 0;
  
  for (const village of villages) {
    // Check if this village is in poor villages list
    const isPoor = isPoorVillage(
      poorVillages,
      village.regencyName,
      village.districtName,
      village.name
    );
    
    const newStatus = isPoor ? IDMStatus.SANGAT_TERTINGGAL : IDMStatus.MAJU;
    const newScore = getIdmScore(newStatus);
    
    await prisma.village.update({
      where: { id: village.id },
      data: {
        idmStatus: newStatus,
        idmScore: parseFloat(newScore.toFixed(2)),
      },
    });
    
    if (isPoor) {
      poorCount++;
      console.log(`  🔴 ${village.regencyName} > ${village.districtName} > ${village.name}: SANGAT_TERTINGGAL`);
    } else {
      prosperousCount++;
    }
  }
  
  // Show some sample of prosperous villages
  console.log(`  🟢 ... dan ${prosperousCount} desa lainnya: MAJU`);
  
  // 4. Report summary
  console.log('\n📊 Update Summary:');
  console.log(`   🔴 Desa Miskin (SANGAT_TERTINGGAL): ${poorCount}`);
  console.log(`   🟢 Desa Sejahtera (MAJU): ${prosperousCount}`);
  console.log(`   📝 Total desa diupdate: ${villages.length}`);

  console.log('\n✅ Seeding completed.');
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
