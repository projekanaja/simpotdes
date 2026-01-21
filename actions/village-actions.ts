/**
 * Village Server Actions - Data fetching for Server Components
 * Application Layer - Use Cases
 */

'use server';

import { villageRepository } from '@/lib/repositories';
import type { VillageFilter } from '@/types/repositories';
import type { VillageFeature, IDMStatus } from '@/types/domain';

/**
 * Fetch all villages (without geometry for list views)
 */
export async function getVillages(filter?: VillageFilter) {
  try {
    const villages = await villageRepository.findAll(filter);
    return { success: true, data: villages };
  } catch (error) {
    console.error('Error fetching villages:', error);
    return { success: false, error: 'Failed to fetch villages' };
  }
}

/**
 * Fetch a single village by ID
 */
export async function getVillageById(id: string) {
  try {
    const village = await villageRepository.findById(id);
    if (!village) {
      return { success: false, error: 'Village not found' };
    }
    return { success: true, data: village };
  } catch (error) {
    console.error('Error fetching village:', error);
    return { success: false, error: 'Failed to fetch village' };
  }
}

/**
 * Fetch villages as GeoJSON FeatureCollection for map rendering
 */
export async function getVillagesGeoJSON(filter?: VillageFilter): Promise<{
  success: boolean;
  data?: GeoJSON.FeatureCollection<GeoJSON.MultiPolygon, VillageFeature['properties']>;
  error?: string;
}> {
  try {
    const features = await villageRepository.findAllWithGeometry(filter);
    
    // Filter out features with null geometry
    const validFeatures = features.filter(f => f.geometry !== null);
    
    const featureCollection: GeoJSON.FeatureCollection<GeoJSON.MultiPolygon, VillageFeature['properties']> = {
      type: 'FeatureCollection',
      features: validFeatures as GeoJSON.Feature<GeoJSON.MultiPolygon, VillageFeature['properties']>[],
    };
    
    return { success: true, data: featureCollection };
  } catch (error) {
    console.error('Error fetching villages GeoJSON:', error);
    return { success: false, error: 'Failed to fetch village geometries' };
  }
}

/**
 * Fetch statistics grouped by regency
 */
export async function getRegencyStats() {
  try {
    const stats = await villageRepository.getStatsByRegency();
    return { success: true, data: stats };
  } catch (error) {
    console.error('Error fetching regency stats:', error);
    return { success: false, error: 'Failed to fetch statistics' };
  }
}

/**
 * Fetch IDM status distribution
 */
export async function getIdmStatusDistribution() {
  try {
    const distribution = await villageRepository.countByIdmStatus();
    return { success: true, data: distribution };
  } catch (error) {
    console.error('Error fetching IDM distribution:', error);
    return { success: false, error: 'Failed to fetch IDM distribution' };
  }
}

/**
 * Search villages by name (for autocomplete)
 * Returns villages with geometry for map display
 * Rate limited to prevent spam
 */
export async function searchVillages(query: string, limit: number = 10) {
  // Rate limit check
  const { rateLimit, RATE_LIMITS } = await import('@/lib/rate-limit');
  const rateLimitResult = await rateLimit(RATE_LIMITS.SEARCH);
  
  if (!rateLimitResult.success) {
    return { 
      success: false, 
      error: 'Terlalu banyak pencarian. Tunggu sebentar dan coba lagi.',
      rateLimit: {
        limit: rateLimitResult.limit,
        remaining: rateLimitResult.remaining,
        reset: rateLimitResult.reset,
      }
    };
  }
  
  try {
    if (!query || query.length < 2) {
      return { success: true, data: [] };
    }
    
    const villages = await villageRepository.searchWithGeometry(query, limit);
    return { success: true, data: villages };
  } catch (error) {
    console.error('Error searching villages:', error);
    return { success: false, error: 'Failed to search villages' };
  }
}
