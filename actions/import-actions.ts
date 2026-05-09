/**
 * Import Actions - Server actions for importing data
 */

'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';

// IDM Status mapping — 5 kategori resmi Kemendes PDTT
const IDM_STATUS_MAP: Record<string, string> = {
  "SANGAT TERTINGGAL": "SANGAT_TERTINGGAL",
  "TERTINGGAL":        "TERTINGGAL",
  "BERKEMBANG":        "BERKEMBANG",
  "MAJU":              "MAJU",
  "MANDIRI":           "MANDIRI",
  // Variasi penulisan
  "SANGAT_TERTINGGAL": "SANGAT_TERTINGGAL",
  // Legacy (jika masih ada data lama)
  "MISKIN EXTREME": "SANGAT_TERTINGGAL",
  "MISKIN ABSOLUT": "TERTINGGAL",
  "MISKIN_EXTREME": "SANGAT_TERTINGGAL",
  "MISKIN_ABSOLUT": "TERTINGGAL",
};

interface IDMImportResult {
  success: boolean;
  updated?: number;
  notFound?: number;
  errors?: string[];
  error?: string;
}

function parseCSV(content: string): string[][] {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  return lines.map(line => {
    // Handle CSV with quotes and various delimiters
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    
    // Detect delimiter (tab, semicolon, or comma)
    let delimiter = ',';
    if (line.includes('\t')) {
      delimiter = '\t';
    } else if (line.includes(';') && !line.includes(',')) {
      delimiter = ';';
    }
    
    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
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
  // Remove dots, spaces, quotes and ensure clean string
  return kode.replace(/[.\s\-"']/g, "").trim();
}

function findColumnIndices(headers: string[]): Record<string, number> {
  const normalized = headers.map(h => h.toUpperCase().replace(/[_\s\-"'.]/g, ""));
  
  const indices: Record<string, number> = {
    kodeDesa: -1,
    skorIdm: -1,
    statusIdm: -1,
    iks: -1,
    ike: -1,
    ikl: -1,
    tahun: -1,
  };
  
  normalized.forEach((header, idx) => {
    if (header.includes("KODEDESA") || header === "KDEBPS" || header === "KODEBPS" || header === "KODE" || header === "KDDESA") {
      indices.kodeDesa = idx;
    }
    if (header.includes("SKORIDM") || header.includes("NILAIIDM") || header === "IDM" || header === "SKOR" || header === "SKORIDM2024" || header === "SKORIDM2025") {
      indices.skorIdm = idx;
    }
    if (header.includes("STATUSIDM") || header === "STATUS" || header === "STATUS2024" || header === "STATUS2025") {
      indices.statusIdm = idx;
    }
    if (header === "IKS" || header.includes("INDEKSSOSIAL") || header.includes("KETAHANANSOSIAL")) {
      indices.iks = idx;
    }
    if (header === "IKE" || header.includes("INDEKSEKONOMI") || header.includes("KETAHANANEKONOMI")) {
      indices.ike = idx;
    }
    if (header === "IKL" || header.includes("INDEKSLINGKUNGAN") || header.includes("KETAHANANLINGKUNGAN") || header.includes("KETAHANANEKOLOGI")) {
      indices.ikl = idx;
    }
    if (header === "TAHUN" || header === "YEAR") {
      indices.tahun = idx;
    }
  });
  
  return indices;
}

/** Parse skor dari string (ganti koma ke titik) */
function parseSkor(val: string | number | undefined): number {
  if (val === undefined || val === null || val === '') return 0;
  return parseFloat(String(val).replace(',', '.')) || 0;
}

/** Tentukan status IDM dari skor — threshold resmi Kemendes */
function determineStatusFromScore(score: number): string {
  if (score > 0.808) return "MANDIRI";
  if (score >= 0.708) return "MAJU";
  if (score >= 0.600) return "BERKEMBANG";
  if (score >= 0.491) return "TERTINGGAL";
  return "SANGAT_TERTINGGAL";
}

/** Parse file Excel/CSV menjadi array of array string */
async function parseFileToRows(fileContent: string | ArrayBuffer, fileName: string): Promise<string[][]> {
  const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');
  
  if (isExcel) {
    const XLSX = await import('xlsx');
    const buffer = typeof fileContent === 'string'
      ? Buffer.from(fileContent, 'base64')
      : Buffer.from(fileContent as ArrayBuffer);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows: string[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];
    return rows.filter(r => r.some(cell => cell !== ''));
  }
  
  // CSV parsing
  const text = typeof fileContent === 'string' ? fileContent : Buffer.from(fileContent as ArrayBuffer).toString('utf-8');
  return parseCSV(text);
}

/**
 * Import IDM data dari file Excel (.xlsx/.xls) atau CSV
 * Mendukung format resmi Kemendes PDTT dan format custom
 */
export async function importIdmData(
  fileContent: string | ArrayBuffer,
  fileName: string = 'data.csv'
): Promise<IDMImportResult> {
  const { rateLimit, RATE_LIMITS } = await import('@/lib/rate-limit');
  const rateLimitResult = await rateLimit(RATE_LIMITS.IMPORT);
  
  if (!rateLimitResult.success) {
    return { 
      success: false, 
      error: `Terlalu banyak import. Tunggu ${Math.ceil((rateLimitResult.reset * 1000 - Date.now()) / 60000)} menit lagi.`
    };
  }
  
  try {
    const rows = await parseFileToRows(fileContent, fileName);
    
    if (rows.length < 2) {
      return { success: false, error: "File kosong atau tidak valid" };
    }
    
    const headerRow = rows[0].map(String);
    const columnIndices = findColumnIndices(headerRow);
    
    if (columnIndices.kodeDesa < 0) {
      return { 
        success: false, 
        error: `Kolom KODE_DESA tidak ditemukan. Header terdeteksi: ${headerRow.join(', ')}`
      };
    }
    
    if (columnIndices.skorIdm < 0 && columnIndices.statusIdm < 0) {
      return { 
        success: false, 
        error: "Kolom SKOR_IDM atau STATUS_IDM tidak ditemukan"
      };
    }
    
    type VillageData = { id: string; kodeBpsDesa: string | null; kodePumDesa: string | null };
    const villages = await prisma.village.findMany({
      select: { id: true, kodeBpsDesa: true, kodePumDesa: true }
    });
    
    const villageByKodeBps = new Map(
      villages.filter((v): v is VillageData & { kodeBpsDesa: string } => !!v.kodeBpsDesa)
               .map(v => [v.kodeBpsDesa, v])
    );
    const villageById = new Map(villages.map((v: VillageData) => [v.id, v]));
    const villageByIdNoDots = new Map(villages.map((v: VillageData) => [v.id.replace(/\./g, ''), v]));
    const villageByKodePum = new Map(
      villages.filter((v): v is VillageData & { kodePumDesa: string } => !!v.kodePumDesa)
               .map(v => [v.kodePumDesa, v])
    );
    
    let updated = 0;
    let notFound = 0;
    const errors: string[] = [];
    
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i].map(String);
      if (row.length < 2) continue;
      
      const rawKodeDesa = row[columnIndices.kodeDesa]?.replace(/["\s']/g, "").trim() ?? "";
      const kodeDesa = rawKodeDesa.replace(/\./g, "");
      
      if (!kodeDesa || kodeDesa.length < 10) continue;
      if (!kodeDesa.startsWith("52")) continue;
      
      const village: VillageData | undefined =
        villageById.get(rawKodeDesa) ??
        villageByIdNoDots.get(kodeDesa) ??
        villageByKodeBps.get(kodeDesa) ??
        villageByKodePum.get(rawKodeDesa) ??
        villageByKodePum.get(kodeDesa) ??
        villageByKodeBps.get(kodeDesa.padStart(13, "0")) ??
        villageByKodeBps.get(kodeDesa.replace(/^0+/, ""));
      
      if (!village) {
        notFound++;
        if (notFound <= 10) errors.push(`Desa tidak ditemukan: ${rawKodeDesa}`);
        continue;
      }
      
      const skorIdm = parseSkor(row[columnIndices.skorIdm]);
      const statusRaw = columnIndices.statusIdm >= 0
        ? row[columnIndices.statusIdm]?.toUpperCase().trim()
        : "";
      const statusIdm = IDM_STATUS_MAP[statusRaw ?? ""] ?? determineStatusFromScore(skorIdm);
      
      const iksScore = columnIndices.iks >= 0 ? parseSkor(row[columnIndices.iks]) || undefined : undefined;
      const ikeScore = columnIndices.ike >= 0 ? parseSkor(row[columnIndices.ike]) || undefined : undefined;
      const iklScore = columnIndices.ikl >= 0 ? parseSkor(row[columnIndices.ikl]) || undefined : undefined;
      const idmYear  = columnIndices.tahun >= 0 ? parseInt(row[columnIndices.tahun]) || undefined : undefined;
      
      try {
        await prisma.village.update({
          where: { id: village.id },
          data: {
            idmScore: skorIdm,
            idmStatus: statusIdm as never,
            ...(iksScore !== undefined && { iksScore }),
            ...(ikeScore !== undefined && { ikeScore }),
            ...(iklScore !== undefined && { iklScore }),
            ...(idmYear  !== undefined && { idmYear }),
          }
        });
        updated++;
      } catch (err) {
        errors.push(`Gagal update ${village.id}: ${err}`);
      }
    }
    
    revalidatePath('/');
    
    return { success: true, updated, notFound, errors: errors.length > 0 ? errors : undefined };
    
  } catch (err) {
    return {
      success: false,
      error: `Error parsing file: ${err instanceof Error ? err.message : 'Unknown error'}`
    };
  }
}

// ============ POVERTY DATA IMPORT ============

interface PovertyImportResult {
  success: boolean;
  updated?: number;
  notFound?: number;
  notFoundList?: string[];
  errors?: string[];
  error?: string;
}

function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .replace(/['"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findPovertyColumnIndices(headers: string[]): Record<string, number> {
  const normalized = headers.map(h => h.toUpperCase().replace(/[_\s\-/"']/g, ""));
  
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

/**
 * Import Poverty Data (Kemiskinan Extreme atau Absolut)
 * Updates IDM status, population, and adds custom fields for KK data
 */
export async function importPovertyData(
  csvContent: string, 
  povertyType: 'extreme' | 'absolute'
): Promise<PovertyImportResult> {
  // Rate limit check
  const { rateLimit, RATE_LIMITS } = await import('@/lib/rate-limit');
  const rateLimitResult = await rateLimit(RATE_LIMITS.IMPORT);
  
  if (!rateLimitResult.success) {
    return { 
      success: false, 
      error: `Terlalu banyak import. Tunggu ${Math.ceil((rateLimitResult.reset * 1000 - Date.now()) / 60000)} menit lagi.`
    };
  }
  
  const statusLabel = povertyType === 'extreme' ? 'Miskin Extreme' : 'Miskin Absolut';
  
  try {
    const rows = parseCSV(csvContent);
    
    if (rows.length < 2) {
      return { success: false, error: "File CSV kosong atau tidak valid" };
    }
    
    const columnIndices = findPovertyColumnIndices(rows[0]);
    
    if (columnIndices.desa === -1) {
      return { 
        success: false, 
        error: `Kolom DESA tidak ditemukan. Header yang terdeteksi: ${rows[0].join(', ')}`
      };
    }
    
    let updated = 0;
    let notFound = 0;
    const notFoundList: string[] = [];
    const errors: string[] = [];
    
    // Custom field keys
    const kkFieldKey = `total_kk_${povertyType}`;
    const kkFieldLabel = `Total KK ${statusLabel}`;
    const individuFieldKey = `total_individu_${povertyType}`;
    const individuFieldLabel = `Total Individu ${statusLabel}`;
    
    // Process data rows
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (row.length < 2) continue;
      
      const kabupaten = columnIndices.kabupaten !== -1 ? normalizeText(row[columnIndices.kabupaten] || "") : "";
      const kecamatan = columnIndices.kecamatan !== -1 ? normalizeText(row[columnIndices.kecamatan] || "") : "";
      const desa = normalizeText(row[columnIndices.desa] || "");
      const totalIndividu = columnIndices.totalIndividu !== -1 ? parseInt(row[columnIndices.totalIndividu] || "0", 10) : 0;
      const totalKK = columnIndices.totalKK !== -1 ? parseInt(row[columnIndices.totalKK] || "0", 10) : 0;
      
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
        notFound++;
        notFoundList.push(`${desa} (${kecamatan}, ${kabupaten})`);
        continue;
      }
      
      try {
        // Update populasi desa (IDM status tidak diubah oleh data kemiskinan)
        await prisma.village.update({
          where: { id: village.id },
          data: { population: totalIndividu },
        });
        
        // Upsert custom field for Total KK
        if (totalKK > 0) {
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
                fieldType: 'NUMBER',
                fieldValue: totalKK.toString(),
                fieldOrder: 10,
                category: 'Kemiskinan',
              },
            });
          }
        }
        
        // Upsert custom field for Total Individu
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
                fieldType: 'NUMBER',
                fieldValue: totalIndividu.toString(),
                fieldOrder: 11,
                category: 'Kemiskinan',
              },
            });
          }
        }
        
        updated++;
      } catch (error) {
        errors.push(`Gagal update ${village.name}: ${error}`);
      }
    }
    
    // Invalidate cache setelah import
    revalidatePath('/');
    
    return {
      success: true,
      updated,
      notFound,
      notFoundList: notFoundList.length > 0 ? notFoundList.slice(0, 20) : undefined,
      errors: errors.length > 0 ? errors : undefined,
    };
    
  } catch (error) {
    return {
      success: false,
      error: `Error parsing CSV: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}
