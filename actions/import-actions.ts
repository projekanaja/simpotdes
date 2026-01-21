/**
 * Import Actions - Server actions for importing data
 */

'use server';

import prisma from '@/lib/db';

// IDM Status mapping
const IDM_STATUS_MAP: Record<string, string> = {
  "MANDIRI": "MANDIRI",
  "MAJU": "MAJU", 
  "BERKEMBANG": "BERKEMBANG",
  "TERTINGGAL": "TERTINGGAL",
  "SANGAT TERTINGGAL": "SANGAT_TERTINGGAL",
  "SANGAT_TERTINGGAL": "SANGAT_TERTINGGAL",
  // Numeric codes
  "5": "MANDIRI",
  "4": "MAJU",
  "3": "BERKEMBANG",
  "2": "TERTINGGAL",
  "1": "SANGAT_TERTINGGAL",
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
    // Handle CSV with quotes and semicolons
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    
    // Detect delimiter (comma or semicolon)
    const delimiter = line.includes(';') && !line.includes(',') ? ';' : ',';
    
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
      select: { id: true, kodeBpsDesa: true }
    });
    
    // Create lookup maps
    const villageByKodeBps = new Map(
      villages.filter(v => v.kodeBpsDesa).map(v => [v.kodeBpsDesa!, v])
    );
    const villageById = new Map(villages.map(v => [v.id, v]));
    
    let updated = 0;
    let notFound = 0;
    const errors: string[] = [];
    
    // Skip header row
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (row.length < 2) continue;
      
      const kodeDesa = columnIndices.kodeDesa >= 0 
        ? normalizeKodeDesa(row[columnIndices.kodeDesa]) 
        : "";
      
      if (!kodeDesa || kodeDesa.length < 10) continue;
      
      // Only process NTB villages (kode provinsi 52)
      if (!kodeDesa.startsWith("52")) continue;
      
      // Only process Lombok (kode kabupaten 52.01-52.05, 52.71)
      const kodeKab = kodeDesa.substring(0, 4);
      const lombokKodes = ["5201", "5202", "5203", "5204", "5271"];
      if (!lombokKodes.includes(kodeKab)) continue;
      
      // Find village
      let village = villageByKodeBps.get(kodeDesa) || villageById.get(kodeDesa);
      
      // Try with different formats
      if (!village) {
        const altKode1 = kodeDesa.padStart(13, "0");
        const altKode2 = kodeDesa.replace(/^0+/, "");
        village = villageByKodeBps.get(altKode1) || villageByKodeBps.get(altKode2);
      }
      
      if (!village) {
        notFound++;
        if (notFound <= 10) {
          errors.push(`Desa tidak ditemukan: ${kodeDesa}`);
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
          where: { id: village.id },
          data: {
            idmScore: skorIdm,
            idmStatus: statusIdm as any,
          }
        });
        updated++;
      } catch (error) {
        errors.push(`Gagal update ${village.id}: ${error}`);
      }
    }
    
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
  if (score >= 0.8155) return "MANDIRI";
  if (score >= 0.7072) return "MAJU";
  if (score >= 0.5989) return "BERKEMBANG";
  if (score >= 0.4907) return "TERTINGGAL";
  return "SANGAT_TERTINGGAL";
}
