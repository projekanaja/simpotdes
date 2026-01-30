/**
 * Import IDM (Indeks Desa Membangun) Data from Kemendesa
 * 
 * Data source: https://idm.kemendesa.go.id
 * 
 * Expected CSV format (from Excel export):
 * KODE_DESA,NAMA_DESA,NAMA_KECAMATAN,NAMA_KABUPATEN,PROVINSI,SKOR_IDM,STATUS_IDM,IKS,IKE,IKL,TAHUN
 * 
 * Or from Kemendesa API/Excel:
 * NO,PROVINSI,KABUPATEN,KECAMATAN,DESA,KODE_DESA,SKOR_IDM_2024,STATUS_2024,IKS,IKE,IKL
 * 
 * Usage:
 * 1. Download IDM data Excel from Kemendesa
 * 2. Export to CSV with UTF-8 encoding
 * 3. Place in docs/idm-ntb-2024.csv
 * 4. Run: bun run scripts/import-idm-data.ts
 */

import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

// IDM Status mapping
const IDM_STATUS_MAP: Record<string, string> = {
  "MANDIRI": "MANDIRI",
  "MISKIN ABSOLUT": "MISKIN_ABSOLUT",
  "MISKIN_ABSOLUT": "MISKIN_ABSOLUT", 
  "MISKIN EXTREME": "MISKIN_EXTREME",
  "MISKIN_EXTREME": "MISKIN_EXTREME",
  // Legacy mappings (convert old status to new)
  "MAJU": "MANDIRI", 
  "BERKEMBANG": "MISKIN_ABSOLUT",
  "TERTINGGAL": "MISKIN_ABSOLUT",
  "SANGAT TERTINGGAL": "MISKIN_EXTREME",
  "SANGAT_TERTINGGAL": "MISKIN_EXTREME",
  // Numeric codes
  "5": "MANDIRI",
  "4": "MANDIRI",
  "3": "MISKIN_ABSOLUT",
  "2": "MISKIN_ABSOLUT",
  "1": "MISKIN_EXTREME",
};

interface IDMRecord {
  kodeDesa: string;
  namaDesa: string;
  namaKecamatan: string;
  namaKabupaten: string;
  skorIdm: number;
  statusIdm: string;
  iks?: number; // Indeks Ketahanan Sosial
  ike?: number; // Indeks Ketahanan Ekonomi  
  ikl?: number; // Indeks Ketahanan Lingkungan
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

function normalizeKodeDesa(kode: string): string {
  // Remove dots and spaces, ensure 10-13 digits
  return kode.replace(/[.\s-]/g, "").trim();
}

function findColumnIndices(headers: string[]): Record<string, number> {
  const normalized = headers.map(h => h.toUpperCase().replace(/[_\s-]/g, ""));
  
  const indices: Record<string, number> = {
    kodeDesa: -1,
    namaDesa: -1,
    namaKecamatan: -1,
    namaKabupaten: -1,
    skorIdm: -1,
    statusIdm: -1,
    iks: -1,
    ike: -1,
    ikl: -1,
  };
  
  normalized.forEach((header, idx) => {
    // Kode Desa
    if (header.includes("KODEDESA") || header === "KDEBPS" || header === "KODEBPS") {
      indices.kodeDesa = idx;
    }
    // Nama Desa
    if (header.includes("NAMADESA") || header === "DESA" || header === "NMDES") {
      indices.namaDesa = idx;
    }
    // Nama Kecamatan
    if (header.includes("KECAMATAN") || header === "KEC" || header === "NMKEC") {
      indices.namaKecamatan = idx;
    }
    // Nama Kabupaten
    if (header.includes("KABUPATEN") || header === "KAB" || header === "NMKAB") {
      indices.namaKabupaten = idx;
    }
    // Skor IDM
    if (header.includes("SKORIDM") || header.includes("NILAIIDM") || header === "IDM") {
      indices.skorIdm = idx;
    }
    // Status IDM
    if (header.includes("STATUSIDM") || header.includes("STATUS")) {
      indices.statusIdm = idx;
    }
    // Sub-indices
    if (header === "IKS" || header.includes("KETAHANANSOSIAL")) {
      indices.iks = idx;
    }
    if (header === "IKE" || header.includes("KETAHANANEKONOMI")) {
      indices.ike = idx;
    }
    if (header === "IKL" || header.includes("KETAHANANLINGKUNGAN") || header.includes("KETAHANANEKOLOGI")) {
      indices.ikl = idx;
    }
  });
  
  return indices;
}

function parseIDMRecords(rows: string[][], columnIndices: Record<string, number>): IDMRecord[] {
  const records: IDMRecord[] = [];
  
  // Skip header row
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length < 5) continue;
    
    const kodeDesa = columnIndices.kodeDesa >= 0 ? normalizeKodeDesa(row[columnIndices.kodeDesa]) : "";
    if (!kodeDesa || kodeDesa.length < 10) continue;
    
    // Filter only NTB (kode provinsi 52)
    if (!kodeDesa.startsWith("52")) continue;
    
    // Filter only Lombok (kode kabupaten 52.01-52.05, 52.71)
    const kodeKab = kodeDesa.substring(0, 4);
    const lombokKodes = ["5201", "5202", "5203", "5204", "5271"];
    if (!lombokKodes.includes(kodeKab)) continue;
    
    const skorStr = columnIndices.skorIdm >= 0 ? row[columnIndices.skorIdm] : "0";
    const skorIdm = parseFloat(skorStr.replace(",", ".")) || 0;
    
    const statusRaw = columnIndices.statusIdm >= 0 ? row[columnIndices.statusIdm].toUpperCase().trim() : "";
    const statusIdm = IDM_STATUS_MAP[statusRaw] || "MANDIRI";
    
    records.push({
      kodeDesa,
      namaDesa: columnIndices.namaDesa >= 0 ? row[columnIndices.namaDesa] : "",
      namaKecamatan: columnIndices.namaKecamatan >= 0 ? row[columnIndices.namaKecamatan] : "",
      namaKabupaten: columnIndices.namaKabupaten >= 0 ? row[columnIndices.namaKabupaten] : "",
      skorIdm,
      statusIdm,
      iks: columnIndices.iks >= 0 ? parseFloat(row[columnIndices.iks]?.replace(",", ".") || "0") || undefined : undefined,
      ike: columnIndices.ike >= 0 ? parseFloat(row[columnIndices.ike]?.replace(",", ".") || "0") || undefined : undefined,
      ikl: columnIndices.ikl >= 0 ? parseFloat(row[columnIndices.ikl]?.replace(",", ".") || "0") || undefined : undefined,
    });
  }
  
  return records;
}

async function importIDMData(csvPath: string) {
  console.log("🚀 Starting IDM Data Import...");
  console.log(`📂 Reading: ${csvPath}`);
  
  if (!fs.existsSync(csvPath)) {
    console.error(`❌ File not found: ${csvPath}`);
    console.log("\n📋 Instructions:");
    console.log("1. Download IDM data from https://idm.kemendesa.go.id");
    console.log("2. Export Excel to CSV (UTF-8 encoding)");
    console.log("3. Save as docs/idm-ntb-2024.csv");
    console.log("4. Run this script again");
    return;
  }
  
  const content = fs.readFileSync(csvPath, "utf-8");
  const rows = parseCSV(content);
  
  if (rows.length < 2) {
    console.error("❌ CSV file is empty or invalid");
    return;
  }
  
  console.log(`📊 Total rows in CSV: ${rows.length}`);
  console.log(`📋 Headers: ${rows[0].join(", ")}`);
  
  const columnIndices = findColumnIndices(rows[0]);
  console.log("\n🔍 Detected columns:");
  Object.entries(columnIndices).forEach(([key, idx]) => {
    console.log(`   ${key}: ${idx >= 0 ? `column ${idx} (${rows[0][idx]})` : "not found"}`);
  });
  
  if (columnIndices.kodeDesa < 0) {
    console.error("❌ Could not find KODE_DESA column");
    return;
  }
  
  const records = parseIDMRecords(rows, columnIndices);
  console.log(`\n📊 Lombok villages found: ${records.length}`);
  
  if (records.length === 0) {
    console.error("❌ No Lombok villages found in CSV");
    return;
  }
  
  // Get all villages from database
  const villages = await prisma.village.findMany({
    select: { id: true, name: true, kodeBpsDesa: true }
  });
  
  console.log(`📊 Villages in database: ${villages.length}`);
  
  // Create lookup maps
  const villageByKodeBps = new Map(
    villages.filter(v => v.kodeBpsDesa).map(v => [v.kodeBpsDesa!, v])
  );
  const villageById = new Map(villages.map(v => [v.id, v]));
  
  let updated = 0;
  let notFound = 0;
  const errors: string[] = [];
  
  for (const record of records) {
    // Try to match by kodeBpsDesa first, then by id
    let village = villageByKodeBps.get(record.kodeDesa) || villageById.get(record.kodeDesa);
    
    // Also try with different formats
    if (!village) {
      // Try adding leading zeros or removing them
      const altKode1 = record.kodeDesa.padStart(13, "0");
      const altKode2 = record.kodeDesa.replace(/^0+/, "");
      village = villageByKodeBps.get(altKode1) || villageByKodeBps.get(altKode2);
    }
    
    if (!village) {
      notFound++;
      if (notFound <= 10) {
        errors.push(`Not found: ${record.kodeDesa} - ${record.namaDesa}, ${record.namaKecamatan}`);
      }
      continue;
    }
    
    try {
      await prisma.village.update({
        where: { id: village.id },
        data: {
          idmScore: record.skorIdm,
          idmStatus: record.statusIdm as any,
        }
      });
      updated++;
      
      if (updated % 100 === 0) {
        console.log(`   Updated ${updated} villages...`);
      }
    } catch (error) {
      errors.push(`Update error for ${village.id}: ${error}`);
    }
  }
  
  console.log("\n📈 Import Summary:");
  console.log(`   ✅ Updated: ${updated}`);
  console.log(`   ⚠️  Not found: ${notFound}`);
  console.log(`   ❌ Errors: ${errors.length}`);
  
  if (errors.length > 0 && errors.length <= 20) {
    console.log("\n⚠️  Issues:");
    errors.forEach(e => console.log(`   - ${e}`));
  }
  
  // Show IDM status distribution
  const distribution = await prisma.village.groupBy({
    by: ["idmStatus"],
    _count: { id: true }
  });
  
  console.log("\n📊 IDM Status Distribution:");
  distribution.forEach(d => {
    console.log(`   ${d.idmStatus}: ${d._count.id} desa`);
  });
}

// Main execution
const csvPath = path.join(process.cwd(), "docs", "idm-ntb-2024.csv");
importIDMData(csvPath)
  .catch(console.error)
  .finally(() => prisma.$disconnect());
