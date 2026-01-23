/**
 * GeoJSON Actions - Server actions for GeoJSON upload and management
 */

'use server';

import prisma from '@/lib/db';

interface GeoJSONFeature {
  type: 'Feature';
  properties: Record<string, unknown>;
  geometry: {
    type: string;
    coordinates: unknown;
  };
}

interface GeoJSONFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

interface ImportGeoJSONResult {
  success: boolean;
  uploadId?: string;
  matched?: number;
  unmatched?: number;
  imported?: number;
  total?: number;
  errors?: string[];
  error?: string;
}

interface GeoJSONUploadDTO {
  id: string;
  name: string;
  fileName: string;
  featureCount: number;
  matchedCount: number;
  unmatchedCount: number;
  fileSize: number;
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage: string | null;
  createdAt: Date;
}

// ============================================================================
// BIG GeoJSON Properties Interface (format dari Badan Informasi Geospasial)
// ============================================================================
interface BIGProperties {
  NAMOBJ?: string;        // Nama objek
  FCODE?: string;         // Feature Code
  REMARK?: string;        // Catatan
  METADATA?: string;      // Metadata referensi
  SRS_ID?: string;        // Sistem Referensi Spasial
  KDBBPS?: string | null; // Kode BPS Kabupaten
  KDCBPS?: string | null; // Kode BPS Kecamatan
  KDCPUM?: string;        // Kode PUM Kecamatan
  KDEBPS?: string | null; // Kode BPS Desa
  KDEPUM?: string;        // Kode PUM Desa
  KDPBPS?: string | null; // Kode BPS Provinsi
  KDPKAB?: string;        // Kode Kabupaten
  KDPPUM?: string;        // Kode PUM Provinsi
  LUASWH?: number;        // Luas (Hektar)
  TIPADM?: number;        // Tipe Administrasi (1=Desa, 2=Kelurahan)
  WADMKC?: string;        // Nama Kecamatan
  WADMKD?: string;        // Nama Desa/Kelurahan
  WADMKK?: string;        // Nama Kabupaten/Kota
  WADMPR?: string;        // Nama Provinsi
  WIADKC?: string | null;
  WIADKK?: string | null;
  WIADPR?: string | null;
  WIADKD?: string | null;
  UUPP?: string;          // Referensi UU/PP
  Shape_Length?: number;
  Shape_Area?: number;
  [key: string]: unknown;
}

/**
 * Parse KODE_DESA from GeoJSON properties
 * Supports multiple column naming conventions
 */
function extractKodeDesa(properties: Record<string, unknown>): string | null {
  // Try different property names
  const possibleKeys = [
    'KODE_DESA', 'KDEBPS', 'KDEPUM', 'kode_desa', 'kodeDesa',
    'KODE', 'kode', 'ID', 'id', 'OBJECTID'
  ];
  
  for (const key of possibleKeys) {
    const value = properties[key];
    if (value && typeof value === 'string') {
      // Normalize: remove dots, spaces
      return value.replace(/[.\s\-]/g, '').trim();
    }
    if (value && typeof value === 'number') {
      return value.toString();
    }
  }
  
  return null;
}

/**
 * Extract village name from properties
 */
function extractNamaDesa(properties: Record<string, unknown>): string | null {
  const possibleKeys = [
    'NAMA_DESA', 'NAMOBJ', 'nama_desa', 'namaDesa', 'NAME', 'name', 'NAMA', 'WADMKD'
  ];
  
  for (const key of possibleKeys) {
    const value = properties[key];
    if (value && typeof value === 'string') {
      return value.trim();
    }
  }
  
  return null;
}

/**
 * Check if GeoJSON is BIG format (contains KDEPUM, WADMKD, etc.)
 */
function isBIGFormat(properties: Record<string, unknown>): boolean {
  return !!(properties.KDEPUM || properties.KDEBPS || properties.WADMKD || properties.NAMOBJ);
}

/**
 * Calculate centroid from polygon coordinates
 */
function calculateCentroid(coordinates: number[][][]): { lat: number; lng: number } {
  const ring = coordinates[0];
  let sumLat = 0;
  let sumLng = 0;
  
  for (const point of ring) {
    sumLng += point[0];
    sumLat += point[1];
  }
  
  return {
    lat: sumLat / ring.length,
    lng: sumLng / ring.length,
  };
}

/**
 * Remove Z dimension from GeoJSON coordinates (convert 3D to 2D)
 */
function stripZDimension(geometry: { type: string; coordinates: unknown }): { type: string; coordinates: unknown } {
  const stripCoordinates = (coords: unknown): unknown => {
    if (Array.isArray(coords)) {
      // Check if this is a coordinate point [x, y, z?]
      if (typeof coords[0] === 'number') {
        // Return only [x, y], strip z if exists
        return [coords[0], coords[1]];
      }
      // Recursively process nested arrays
      return coords.map(stripCoordinates);
    }
    return coords;
  };

  return {
    type: geometry.type,
    coordinates: stripCoordinates(geometry.coordinates),
  };
}

/**
 * Escape SQL string value
 */
function escapeSQL(value: string | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

/**
 * Convert TIPADM to TipeAdministrasi enum
 */
function getTipeAdministrasi(tipadm: number | undefined): string {
  return tipadm === 2 ? 'KELURAHAN' : 'DESA';
}

/**
 * Import GeoJSON and update village boundaries
 */
export async function importGeoJSON(
  content: string, 
  fileName: string
): Promise<ImportGeoJSONResult> {
  let uploadId: string | undefined;
  
  try {
    // Parse GeoJSON
    const geojson: GeoJSONFeatureCollection = JSON.parse(content);
    
    if (geojson.type !== 'FeatureCollection') {
      return { success: false, error: 'File harus berupa GeoJSON FeatureCollection' };
    }
    
    if (!geojson.features || geojson.features.length === 0) {
      return { success: false, error: 'GeoJSON tidak memiliki fitur' };
    }

    // Create upload record
    const upload = await prisma.geoJSONUpload.create({
      data: {
        name: fileName.replace(/\.(geojson|json)$/i, ''),
        fileName,
        featureCount: geojson.features.length,
        fileSize: new Blob([content]).size,
        status: 'PROCESSING',
      },
    });
    uploadId = upload.id;

    let matched = 0;
    let unmatched = 0;
    const errors: string[] = [];

    // Process each feature
    for (const feature of geojson.features) {
      if (!feature.geometry || feature.geometry.type !== 'Polygon' && feature.geometry.type !== 'MultiPolygon') {
        errors.push(`Skipped feature: invalid geometry type ${feature.geometry?.type}`);
        unmatched++;
        continue;
      }

      const kodeDesa = extractKodeDesa(feature.properties);
      const namaDesa = extractNamaDesa(feature.properties);
      
      if (!kodeDesa) {
        errors.push(`Skipped feature: no KODE_DESA found${namaDesa ? ` (${namaDesa})` : ''}`);
        unmatched++;
        continue;
      }

      // Convert Polygon to MultiPolygon if needed
      let geometry = feature.geometry;
      if (geometry.type === 'Polygon') {
        geometry = {
          type: 'MultiPolygon',
          coordinates: [geometry.coordinates],
        };
      }

      // Create GeoJSON string for PostGIS
      const geoJsonString = JSON.stringify(geometry);

      // Try to find village by various codes
      const village = await prisma.village.findFirst({
        where: {
          OR: [
            { id: kodeDesa },
            { kodeBpsDesa: kodeDesa },
            { kodePumDesa: kodeDesa },
          ],
        },
      });

      if (!village) {
        errors.push(`Village not found: ${kodeDesa}${namaDesa ? ` (${namaDesa})` : ''}`);
        unmatched++;
        continue;
      }

      // Update village geometry using raw SQL for PostGIS
      try {
        // Calculate centroid and update geometry
        await prisma.$executeRawUnsafe(`
          UPDATE "Village" 
          SET 
            geometry = ST_SetSRID(ST_GeomFromGeoJSON($1), 4326),
            "centerLat" = ST_Y(ST_Centroid(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326))),
            "centerLng" = ST_X(ST_Centroid(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326))),
            "updatedAt" = NOW()
          WHERE id = $2
        `, geoJsonString, village.id);
        
        matched++;
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Unknown error';
        errors.push(`Failed to update ${kodeDesa}: ${errMsg}`);
        unmatched++;
      }
    }

    // Update upload record
    await prisma.geoJSONUpload.update({
      where: { id: uploadId },
      data: {
        matchedCount: matched,
        unmatchedCount: unmatched,
        status: 'COMPLETED',
        errorMessage: errors.length > 0 ? errors.slice(0, 10).join('\n') : null,
      },
    });

    return {
      success: true,
      uploadId,
      matched,
      unmatched,
      total: geojson.features.length,
      errors: errors.slice(0, 20), // Limit errors returned
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Update upload record if created
    if (uploadId) {
      await prisma.geoJSONUpload.update({
        where: { id: uploadId },
        data: {
          status: 'FAILED',
          errorMessage,
        },
      }).catch(console.error);
    }
    
    console.error('Error importing GeoJSON:', error);
    return { success: false, error: `Gagal import GeoJSON: ${errorMessage}` };
  }
}

// ============================================================================
// Import BIG GeoJSON - Upsert villages (create or update)
// Digunakan untuk import data dari BIG seperti lombok_desa.geojson
// ============================================================================

/**
 * Import BIG format GeoJSON and create/update villages
 * This function will INSERT new villages or UPDATE existing ones
 */
export async function importBIGGeoJSON(
  content: string, 
  fileName: string
): Promise<ImportGeoJSONResult> {
  let uploadId: string | undefined;
  
  try {
    // Parse GeoJSON
    const geojson: GeoJSONFeatureCollection = JSON.parse(content);
    
    if (geojson.type !== 'FeatureCollection') {
      return { success: false, error: 'File harus berupa GeoJSON FeatureCollection' };
    }
    
    if (!geojson.features || geojson.features.length === 0) {
      return { success: false, error: 'GeoJSON tidak memiliki fitur' };
    }

    // Create upload record
    const upload = await prisma.geoJSONUpload.create({
      data: {
        name: `[BIG Import] ${fileName.replace(/\.(geojson|json)$/i, '')}`,
        fileName,
        featureCount: geojson.features.length,
        fileSize: new Blob([content]).size,
        status: 'PROCESSING',
      },
    });
    uploadId = upload.id;

    let imported = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    // Process each feature
    for (const feature of geojson.features) {
      const props = feature.properties as BIGProperties;
      
      // Skip if not valid geometry
      if (!feature.geometry || (feature.geometry.type !== 'Polygon' && feature.geometry.type !== 'MultiPolygon')) {
        errors.push(`Skipped: invalid geometry type ${feature.geometry?.type}`);
        skipped++;
        continue;
      }

      // Get village ID (prefer KDEPUM, fallback to KDEBPS)
      const villageId = props.KDEPUM || props.KDEBPS;
      const villageName = props.WADMKD || props.NAMOBJ;
      
      if (!villageId) {
        errors.push(`Skipped: no KDEPUM/KDEBPS found${villageName ? ` (${villageName})` : ''}`);
        skipped++;
        continue;
      }

      if (!villageName) {
        errors.push(`Skipped: no village name for ${villageId}`);
        skipped++;
        continue;
      }

      try {
        // Convert Polygon to MultiPolygon if needed
        let geometry = feature.geometry;
        if (geometry.type === 'Polygon') {
          geometry = {
            type: 'MultiPolygon',
            coordinates: [geometry.coordinates as number[][][]],
          };
        }

        // Strip Z dimension (3D coordinates) to avoid PostGIS error
        geometry = stripZDimension(geometry);

        // Calculate centroid
        const coords = geometry.coordinates as number[][][][];
        const centroid = calculateCentroid(coords[0]);
        
        // Convert luas hektar to km² (1 km² = 100 hektar)
        const areaKm2 = (props.LUASWH || 0) / 100;
        
        // Create GeoJSON string for PostGIS
        const geoJsonString = JSON.stringify(geometry);

        // Check if village exists
        const existing = await prisma.village.findUnique({
          where: { id: villageId }
        });

        if (existing) {
          // UPDATE existing village
          await prisma.$executeRawUnsafe(`
            UPDATE "Village" 
            SET 
              name = ${escapeSQL(villageName)},
              "districtName" = ${escapeSQL(props.WADMKC)},
              "regencyName" = ${escapeSQL(props.WADMKK)},
              "provinceName" = ${escapeSQL(props.WADMPR)},
              "kodeBpsDesa" = ${escapeSQL(props.KDEBPS)},
              "kodePumDesa" = ${escapeSQL(props.KDEPUM)},
              "kodeBpsKecamatan" = ${escapeSQL(props.KDCBPS)},
              "kodePumKecamatan" = ${escapeSQL(props.KDCPUM)},
              "kodeBpsKabupaten" = ${escapeSQL(props.KDBBPS)},
              "kodeKabupaten" = ${escapeSQL(props.KDPKAB)},
              "kodeBpsProvinsi" = ${escapeSQL(props.KDPBPS)},
              "kodePumProvinsi" = ${escapeSQL(props.KDPPUM)},
              fcode = ${escapeSQL(props.FCODE)},
              remark = ${escapeSQL(props.REMARK)},
              metadata = ${escapeSQL(props.METADATA)},
              "srsId" = ${escapeSQL(props.SRS_ID)},
              uupp = ${escapeSQL(props.UUPP)},
              "tipeAdministrasi" = '${getTipeAdministrasi(props.TIPADM)}',
              area = ${areaKm2},
              "luasHektar" = ${props.LUASWH || 0},
              "shapeLength" = ${props.Shape_Length || 0},
              "shapeArea" = ${props.Shape_Area || 0},
              "centerLat" = ${centroid.lat},
              "centerLng" = ${centroid.lng},
              geometry = ST_SetSRID(ST_GeomFromGeoJSON($1), 4326),
              "updatedAt" = NOW()
            WHERE id = $2
          `, geoJsonString, villageId);
          
          updated++;
        } else {
          // INSERT new village
          await prisma.$executeRawUnsafe(`
            INSERT INTO "Village" (
              id, name, "districtName", "regencyName", "provinceName",
              "kodeBpsDesa", "kodePumDesa", "kodeBpsKecamatan", "kodePumKecamatan",
              "kodeBpsKabupaten", "kodeKabupaten", "kodeBpsProvinsi", "kodePumProvinsi",
              fcode, remark, metadata, "srsId", uupp,
              "tipeAdministrasi", area, "luasHektar", "shapeLength", "shapeArea",
              "idmStatus", "centerLat", "centerLng", geometry, "updatedAt"
            )
            VALUES (
              $1, $2, $3, $4, $5,
              $6, $7, $8, $9,
              $10, $11, $12, $13,
              $14, $15, $16, $17, $18,
              $19, $20, $21, $22, $23,
              'BERKEMBANG', $24, $25,
              ST_SetSRID(ST_GeomFromGeoJSON($26), 4326),
              NOW()
            )
          `,
            villageId,
            villageName,
            props.WADMKC || null,
            props.WADMKK || null,
            props.WADMPR || null,
            props.KDEBPS || null,
            props.KDEPUM || null,
            props.KDCBPS || null,
            props.KDCPUM || null,
            props.KDBBPS || null,
            props.KDPKAB || null,
            props.KDPBPS || null,
            props.KDPPUM || null,
            props.FCODE || null,
            props.REMARK || null,
            props.METADATA || null,
            props.SRS_ID || null,
            props.UUPP || null,
            getTipeAdministrasi(props.TIPADM),
            areaKm2,
            props.LUASWH || 0,
            props.Shape_Length || 0,
            props.Shape_Area || 0,
            centroid.lat,
            centroid.lng,
            geoJsonString
          );
          
          imported++;
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Unknown error';
        errors.push(`Failed ${villageId} (${villageName}): ${errMsg}`);
        skipped++;
      }
    }

    // Update upload record
    await prisma.geoJSONUpload.update({
      where: { id: uploadId },
      data: {
        matchedCount: updated,
        unmatchedCount: imported, // Using unmatchedCount to store "imported" count
        status: 'COMPLETED',
        errorMessage: errors.length > 0 
          ? `Imported: ${imported}, Updated: ${updated}, Skipped: ${skipped}\n${errors.slice(0, 10).join('\n')}` 
          : `Imported: ${imported}, Updated: ${updated}`,
      },
    });

    return {
      success: true,
      uploadId,
      imported,
      matched: updated,
      unmatched: skipped,
      total: geojson.features.length,
      errors: errors.slice(0, 20),
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    if (uploadId) {
      await prisma.geoJSONUpload.update({
        where: { id: uploadId },
        data: {
          status: 'FAILED',
          errorMessage,
        },
      }).catch(console.error);
    }
    
    console.error('Error importing BIG GeoJSON:', error);
    return { success: false, error: `Gagal import BIG GeoJSON: ${errorMessage}` };
  }
}

/**
 * Get list of GeoJSON uploads
 */
export async function getGeoJSONUploads(): Promise<{
  success: boolean;
  data?: GeoJSONUploadDTO[];
  error?: string;
}> {
  try {
    const uploads = await prisma.geoJSONUpload.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    
    return { success: true, data: uploads };
  } catch (error) {
    console.error('Error fetching GeoJSON uploads:', error);
    return { success: false, error: 'Failed to fetch uploads' };
  }
}

/**
 * Delete a GeoJSON upload record
 * Note: This only deletes the upload record, not the village geometries
 */
export async function deleteGeoJSONUpload(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await prisma.geoJSONUpload.delete({
      where: { id },
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting GeoJSON upload:', error);
    return { success: false, error: 'Failed to delete upload' };
  }
}

/**
 * Get statistics about village geometries
 */
export async function getGeometryStats(): Promise<{
  success: boolean;
  data?: {
    totalVillages: number;
    withGeometry: number;
    withoutGeometry: number;
  };
  error?: string;
}> {
  try {
    const [total, withGeometry] = await Promise.all([
      prisma.village.count(),
      prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*) as count FROM "Village" WHERE geometry IS NOT NULL
      `.then(res => Number(res[0].count)),
    ]);
    
    return {
      success: true,
      data: {
        totalVillages: total,
        withGeometry,
        withoutGeometry: total - withGeometry,
      },
    };
  } catch (error) {
    console.error('Error fetching geometry stats:', error);
    return { success: false, error: 'Failed to fetch geometry stats' };
  }
}
