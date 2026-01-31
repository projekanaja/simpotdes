/**
 * Import Poverty Data (Kemiskinan) from CSV files
 * 
 * This script reads CSV files from data/miskin folder and updates:
 * 1. IDM Status based on filename (extreme -> MISKIN_EXTREME, absolute -> MISKIN_ABSOLUT)
 * 2. Population from TOTAL_INDIVIDU column
 * 3. Custom fields: Total KK (households)
 * 
 * Expected CSV format:
 * NO,KABUPATEN/KOTA,KECAMATAN,DESA,TOTAL_INDIVIDU,TOTAL_KK
 * 
 * Usage:
 * bun run scripts/import-poverty-data.ts
 * 
 * Or with specific file:
 * bun run scripts/import-poverty-data.ts --file=kemiskinan_extreme_ntb_2025.csv
 */

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient, FieldType } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

const connectionString = process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5433/simpotdes?schema=public";

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// IDM Status mapping based on filename patterns
function getIDMStatusFromFilename(filename: string): string | null {
  const lower = filename.toLowerCase();

  if (lower.includes("extreme") || lower.includes("ekstrem")) {
    return "MISKIN_EXTREME";
  }
  if (lower.includes("absolute") || lower.includes("absolut")) {
    return "MISKIN_ABSOLUT";
  }

  return null;
}

interface PovertyRecord {
  kabupaten: string;
  kecamatan: string;
  desa: string;
  totalIndividu: number;
  totalKK: number;
  idmStatus: string;
}

function parseCSV(content: string): string[][] {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  return lines.map(line => {
    // Handle CSV with quotes
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  });
}

function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .replace(/['"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findColumnIndices(headers: string[]): Record<string, number> {
  const normalized = headers.map(h => h.toUpperCase().replace(/[_\s-/]/g, ""));

  const indices: Record<string, number> = {
    kabupaten: -1,
    kecamatan: -1,
    desa: -1,
    totalIndividu: -1,
    totalKK: -1,
  };

  normalized.forEach((header, idx) => {
    if (header.includes("KABUPATENKOTA") || header === "KABUPATEN" || header === "KOTA") {
      indices.kabupaten = idx;
    }
    if (header === "KECAMATAN") {
      indices.kecamatan = idx;
    }
    if (header === "DESA" || header === "KELURAHAN" || header === "DESAKELURAHAN") {
      indices.desa = idx;
    }
    if (header.includes("TOTALINDIVIDU") || header === "INDIVIDU" || header === "JUMLAHINDIVIDU") {
      indices.totalIndividu = idx;
    }
    if (header.includes("TOTALKK") || header === "KK" || header === "JUMLAHKK") {
      indices.totalKK = idx;
    }
  });

  return indices;
}

async function processCSVFile(filePath: string, dryRun: boolean = false): Promise<{
  total: number;
  matched: number;
  updated: number;
  notFound: string[];
}> {
  const filename = path.basename(filePath);
  const idmStatus = getIDMStatusFromFilename(filename);

  if (!idmStatus) {
    console.warn(`⚠️  Cannot determine IDM status from filename: ${filename}`);
    console.warn('   Expected patterns: "extreme", "ekstrem", "absolute", "absolut"');
    return { total: 0, matched: 0, updated: 0, notFound: [] };
  }

  console.log(`\n📄 Processing: ${filename}`);
  console.log(`   IDM Status: ${idmStatus}`);

  const content = fs.readFileSync(filePath, "utf-8");
  const rows = parseCSV(content);

  if (rows.length < 2) {
    console.error("   ❌ File is empty or has no data rows");
    return { total: 0, matched: 0, updated: 0, notFound: [] };
  }

  const headers = rows[0];
  const indices = findColumnIndices(headers);

  console.log(`   Columns found:`, indices);

  // Validate required columns
  if (indices.desa === -1) {
    console.error("   ❌ Missing required column: DESA");
    return { total: 0, matched: 0, updated: 0, notFound: [] };
  }

  const dataRows = rows.slice(1);
  const stats = {
    total: dataRows.length,
    matched: 0,
    updated: 0,
    notFound: [] as string[],
  };

  // Get custom field key for Total KK
  const kkFieldKey = `total_kk_${idmStatus.toLowerCase()}`;
  const kkFieldLabel = idmStatus === 'MISKIN_EXTREME'
    ? 'Total KK Miskin Extreme'
    : 'Total KK Miskin Absolut';

  const individuFieldKey = `total_individu_${idmStatus.toLowerCase()}`;
  const individuFieldLabel = idmStatus === 'MISKIN_EXTREME'
    ? 'Total Individu Miskin Extreme'
    : 'Total Individu Miskin Absolut';

  for (const row of dataRows) {
    const kabupaten = indices.kabupaten !== -1 ? normalizeText(row[indices.kabupaten] || "") : "";
    const kecamatan = indices.kecamatan !== -1 ? normalizeText(row[indices.kecamatan] || "") : "";
    const desa = normalizeText(row[indices.desa] || "");
    const totalIndividu = indices.totalIndividu !== -1 ? parseInt(row[indices.totalIndividu] || "0", 10) : 0;
    const totalKK = indices.totalKK !== -1 ? parseInt(row[indices.totalKK] || "0", 10) : 0;

    if (!desa) continue;

    // Find village by name matching
    const villages = await prisma.village.findMany({
      where: {
        name: {
          equals: desa,
          mode: 'insensitive',
        },
      },
      include: {
        customFields: true,
      },
    });

    // Filter by kecamatan if multiple matches
    let village = villages[0];
    if (villages.length > 1 && kecamatan) {
      village = villages.find(v =>
        normalizeText(v.districtName).includes(kecamatan) ||
        kecamatan.includes(normalizeText(v.districtName))
      ) || villages[0];
    }

    if (!village) {
      stats.notFound.push(`${desa} (${kecamatan}, ${kabupaten})`);
      continue;
    }

    stats.matched++;

    if (dryRun) {
      console.log(`   ✓ Would update: ${village.name} -> ${idmStatus}, population=${totalIndividu}, KK=${totalKK}`);
      continue;
    }

    // Update village
    await prisma.village.update({
      where: { id: village.id },
      data: {
        idmStatus: idmStatus as any,
        population: totalIndividu,
      },
    });

    // Upsert custom fields for Total KK
    if (totalKK > 0) {
      // Check if field exists
      const existingKKField = village.customFields.find(f => f.fieldKey === kkFieldKey);

      if (existingKKField) {
        await prisma.villageCustomField.update({
          where: { id: existingKKField.id },
          data: { fieldValue: totalKK.toString() },
        });
      } else {
        await prisma.villageCustomField.create({
          data: {
            villageId: village.id,
            fieldKey: kkFieldKey,
            fieldLabel: kkFieldLabel,
            fieldType: FieldType.NUMBER,
            fieldValue: totalKK.toString(),
            fieldOrder: 10,
            category: 'Kemiskinan',
          },
        });
      }
    }

    // Also store Total Individu as custom field for reference
    if (totalIndividu > 0) {
      const existingIndividuField = village.customFields.find(f => f.fieldKey === individuFieldKey);

      if (existingIndividuField) {
        await prisma.villageCustomField.update({
          where: { id: existingIndividuField.id },
          data: { fieldValue: totalIndividu.toString() },
        });
      } else {
        await prisma.villageCustomField.create({
          data: {
            villageId: village.id,
            fieldKey: individuFieldKey,
            fieldLabel: individuFieldLabel,
            fieldType: FieldType.NUMBER,
            fieldValue: totalIndividu.toString(),
            fieldOrder: 11,
            category: 'Kemiskinan',
          },
        });
      }
    }

    stats.updated++;
  }

  return stats;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const specificFile = args.find(a => a.startsWith("--file="))?.replace("--file=", "");

  console.log("═".repeat(60));
  console.log("📊 IMPORT DATA KEMISKINAN NTB");
  console.log("═".repeat(60));

  if (dryRun) {
    console.log("⚠️  DRY RUN MODE - No changes will be made\n");
  }

  const miskinDir = path.join(process.cwd(), "data", "miskin");

  if (!fs.existsSync(miskinDir)) {
    console.error(`❌ Directory not found: ${miskinDir}`);
    process.exit(1);
  }

  // Get CSV files
  let csvFiles: string[];

  if (specificFile) {
    const filePath = path.join(miskinDir, specificFile);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ File not found: ${filePath}`);
      process.exit(1);
    }
    csvFiles = [specificFile];
  } else {
    csvFiles = fs.readdirSync(miskinDir).filter(f => f.endsWith(".csv"));
  }

  if (csvFiles.length === 0) {
    console.log("❌ No CSV files found in data/miskin folder");
    process.exit(1);
  }

  console.log(`📁 Found ${csvFiles.length} CSV file(s):`);
  csvFiles.forEach(f => console.log(`   - ${f}`));

  const totalStats = {
    total: 0,
    matched: 0,
    updated: 0,
    notFound: [] as string[],
  };

  for (const file of csvFiles) {
    const filePath = path.join(miskinDir, file);
    const stats = await processCSVFile(filePath, dryRun);

    totalStats.total += stats.total;
    totalStats.matched += stats.matched;
    totalStats.updated += stats.updated;
    totalStats.notFound.push(...stats.notFound);
  }

  // Print summary
  console.log("\n" + "═".repeat(60));
  console.log("📊 RINGKASAN IMPORT");
  console.log("═".repeat(60));
  console.log(`Total baris data     : ${totalStats.total}`);
  console.log(`Desa ditemukan       : ${totalStats.matched}`);
  console.log(`Desa diupdate        : ${totalStats.updated}`);
  console.log(`Desa tidak ditemukan : ${totalStats.notFound.length}`);

  if (totalStats.notFound.length > 0) {
    console.log("\n⚠️  Desa yang tidak ditemukan:");
    // Show first 20
    totalStats.notFound.slice(0, 20).forEach(d => console.log(`   - ${d}`));
    if (totalStats.notFound.length > 20) {
      console.log(`   ... dan ${totalStats.notFound.length - 20} lainnya`);
    }
    
    // Save to CSV file
    const unmatchedPath = path.join(miskinDir, "desa_tidak_cocok.csv");
    const csvContent = "NO,DESA,KECAMATAN,KABUPATEN\n" + 
      totalStats.notFound.map((d, i) => {
        // Parse format: "DESA (KECAMATAN, KABUPATEN)"
        const match = d.match(/^(.+?)\s*\((.+?),\s*(.+?)\)$/);
        if (match) {
          return `${i + 1},"${match[1]}","${match[2]}","${match[3]}"`;
        }
        return `${i + 1},"${d}","",""`;
      }).join("\n");
    
    fs.writeFileSync(unmatchedPath, csvContent, "utf-8");
    console.log(`\n📄 Daftar lengkap disimpan ke: ${unmatchedPath}`);
  }

  if (dryRun) {
    console.log("\n💡 Jalankan tanpa --dry-run untuk melakukan update");
  }

  console.log("\n✅ Selesai!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
