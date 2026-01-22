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
    'NAMA_DESA', 'NAMOBJ', 'nama_desa', 'namaDesa', 'NAME', 'name', 'NAMA'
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
