/**
 * Import Actions - Server actions for importing data
 */

'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';

// IDM Status mapping
const IDM_STATUS_MAP: Record<string, string> = {
  "MANDIRI": "MANDIRI",
  "MISKIN ABSOLUT": "MISKIN_ABSOLUT",
  "MISKIN EXTREME": "MISKIN_EXTREME",
  "3": "MANDIRI",
  "2": "MISKIN_ABSOLUT",
  "1": "MISKIN_EXTREME",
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
  const normalized = headers.map(h => h.toUpperCase().replace(/[_\s\-"']/g, ""));
  
  const indices: Record<string, number> = {
    kodeDesa: -1,
    skorIdm: -1,
    statusIdm: -1,
  };
  
  normalized.forEach((header, idx) => {
    // Kode Desa
    if (header.includes("KODEDESA") || header === "KDEBPS" || header === "KODEBPS" || header === "KODE") {
      indices.kodeDesa = idx;
    }
    // Skor IDM
    if (header.includes("SKORIDM") || header.includes("NILAIIDM") || header === "IDM" || header === "SKOR") {
      indices.skorIdm = idx;
    }
    // Status IDM
    if (header.includes("STATUSIDM") || header.includes("STATUS")) {
      indices.statusIdm = idx;
    }
  });
  
  return indices;
}

/**
 * Import IDM data from CSV content
 * Rate limited to prevent abuse
 */
export async function importIdmData(csvContent: string): Promise<IDMImportResult> {
  // Rate limit check - strict limit for import operations
  const { rateLimit, RATE_LIMITS } = await import('@/lib/rate-limit');
  const rateLimitResult = await rateLimit(RATE_LIMITS.IMPORT);
  
  if (!rateLimitResult.success) {
    return { 
      success: false, 
      error: `Terlalu banyak import. Tunggu ${Math.ceil((rateLimitResult.reset * 1000 - Date.now()) / 60000)} menit lagi.`
    };
  }
  
  try {
    const rows = parseCSV(csvContent);
    
    if (rows.length < 2) {
      return { success: false, error: "File CSV kosong atau tidak valid" };
    }
    
    const columnIndices = findColumnIndices(rows[0]);
    
    if (columnIndices.kodeDesa < 0) {
      return { 
        success: false, 
        error: `Kolom KODE_DESA tidak ditemukan. Header yang terdeteksi: ${rows[0].join(', ')}`
      };
    }
    
    if (columnIndices.skorIdm < 0 && columnIndices.statusIdm < 0) {
      return { 
        success: false, 
        error: "Kolom SKOR_IDM atau STATUS_IDM tidak ditemukan"
      };
    }
    
    // Get all villages from database
    const villages = await prisma.village.findMany({
      select: { id: true, kodeBpsDesa: true, kodePumDesa: true }
    });
    
    type VillageData = { id: string; kodeBpsDesa: string | null; kodePumDesa: string | null };
    
    // Create lookup maps - support multiple formats
    const villageByKodeBps = new Map(
      villages.filter((v: any): v is VillageData & { kodeBpsDesa: string } => !!v.kodeBpsDesa).map((v: any) => [v.kodeBpsDesa, v])
    );
    // Map by ID (which is KDEPUM with dots like "52.71.06.1005")
    const villageById = new Map(villages.map((v: VillageData) => [v.id, v]));
    // Map by ID without dots (like "5271061005")
    const villageByIdNoDots = new Map(villages.map((v: VillageData) => [v.id.replace(/\./g, ''), v]));
    // Map by kodePumDesa if available
    const villageByKodePum = new Map(
      villages.filter((v: any): v is VillageData & { kodePumDesa: string } => !!v.kodePumDesa).map((v: any) => [v.kodePumDesa, v])
    );
    
    let updated = 0;
    let notFound = 0;
    const errors: string[] = [];
    
    // Skip header row
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (row.length < 2) continue;
      
      // Get raw kode desa from CSV (preserve dots if present)
      const rawKodeDesa = columnIndices.kodeDesa >= 0 
        ? row[columnIndices.kodeDesa].replace(/["\s']/g, "").trim()
        : "";
      
      // Normalized version without dots
      const kodeDesa = rawKodeDesa.replace(/\./g, "");
      
      if (!kodeDesa || kodeDesa.length < 10) continue;
      
      // Only process NTB villages (kode provinsi 52)
      if (!kodeDesa.startsWith("52")) continue;
      
      // Process ALL NTB regions including Lombok, Sumbawa, Bima, Dompu
      // Lombok: 5201 (Lobar), 5202 (Loteng), 5203 (Lotim), 5204 (Sumbawa), 5205 (Dompu)
      // 5206 (Bima), 5207 (Sumbawa Barat), 5208 (Lombok Utara), 5271 (Mataram), 5272 (Kota Bima)
      // No filter needed - all NTB villages are valid
      
      // Find village - try multiple formats
      let village: VillageData | unknown = 
        villageById.get(rawKodeDesa) ||           // Try with dots: "52.71.06.1005"
        villageByIdNoDots.get(kodeDesa) ||        // Try without dots: "5271061005"
        villageByKodeBps.get(kodeDesa) ||         // Try kodeBps
        villageByKodePum.get(rawKodeDesa) ||      // Try kodePum with dots
        villageByKodePum.get(kodeDesa);           // Try kodePum without dots
      
      // Try alternative formats
      if (!village) {
        const altKode1 = kodeDesa.padStart(13, "0");
        const altKode2 = kodeDesa.replace(/^0+/, "");
        village = villageByKodeBps.get(altKode1) || villageByKodeBps.get(altKode2);
      }
      
      if (!village) {
        notFound++;
        if (notFound <= 10) {
          errors.push(`Desa tidak ditemukan: ${rawKodeDesa}`);
        }
        continue;
      }
      
      // Parse IDM data
      const skorStr = columnIndices.skorIdm >= 0 ? row[columnIndices.skorIdm] : "0";
      const skorIdm = parseFloat(skorStr.replace(",", ".")) || 0;
      
      const statusRaw = columnIndices.statusIdm >= 0 
        ? row[columnIndices.statusIdm].toUpperCase().trim() 
        : "";
      const statusIdm = IDM_STATUS_MAP[statusRaw] || determineStatusFromScore(skorIdm);
      
      try {
        await prisma.village.update({
          where: { id: (village as VillageData).id },
          data: {
            idmScore: skorIdm,
            idmStatus: statusIdm as any,
          }
        });
        updated++;
      } catch (error) {
        errors.push(`Gagal update ${(village as VillageData).id}: ${error}`);
      }
    }
    
    // Invalidate cache setelah import
    revalidatePath('/');
    
    return {
      success: true,
      updated,
      notFound,
      errors: errors.length > 0 ? errors : undefined,
    };
    
  } catch (error) {
    return {
      success: false,
      error: `Error parsing CSV: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Determine IDM status from score
 */
function determineStatusFromScore(score: number): string {
  if (score >= 0.80) return "MANDIRI";
  if (score >= 0.50) return "MISKIN_ABSOLUT";
  return "MISKIN_EXTREME";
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
  
  const idmStatus = povertyType === 'extreme' ? 'MISKIN_EXTREME' : 'MISKIN_ABSOLUT';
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
        // Update village IDM status and population
        await prisma.village.update({
          where: { id: village.id },
          data: {
            idmStatus: idmStatus as any,
            population: totalIndividu,
          },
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
