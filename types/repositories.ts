/**
 * Repository Interfaces - Abstractions for data access
 * Following Clean Architecture: Domain layer defines interfaces, Infrastructure implements them
 */

import type { IDMStatus, VillageFeature } from './domain';

// ============================================
// VILLAGE REPOSITORY
// ============================================

/**
 * Filter options for querying villages
 */
export interface VillageFilter {
  regencyName?: string;
  districtName?: string;
  idmStatus?: IDMStatus;
  search?: string;
  page?: number;
  limit?: number;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Village data as returned from repository (DB model)
 */
export interface VillageDTO {
  id: string;
  name: string;
  districtName: string;
  regencyName: string;
  provinceName: string;
  centerLat: number | null;
  centerLng: number | null;
  population: number;
  area: number;
  idmStatus: string;
  idmScore: number;
  povertyRate: number | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Village with GeoJSON geometry for map rendering
 */
export interface VillageWithGeometry extends VillageDTO {
  geometry: GeoJSON.MultiPolygon | null;
}

/**
 * Repository interface for Village data access
 * Implement this interface in lib/repositories/
 */
export interface IVillageRepository {
  /**
   * Get all villages with optional filters
   */
  findAll(filter?: VillageFilter): Promise<VillageDTO[]>;
  
  /**
   * Get a single village by ID
   */
  findById(id: string): Promise<VillageDTO | null>;
  
  /**
   * Get villages with their PostGIS geometry as GeoJSON
   */
  findAllWithGeometry(filter?: VillageFilter): Promise<VillageFeature[]>;
  
  /**
   * Get aggregated statistics by regency
   */
  getStatsByRegency(): Promise<RegencyStats[]>;
  
  /**
   * Count villages by IDM status
   */
  countByIdmStatus(): Promise<IdmStatusCount[]>;
  
  /**
   * Search villages by name with geometry (for map search autocomplete)
   */
  searchWithGeometry(query: string, limit?: number): Promise<VillageFeature[]>;
}

// ============================================
// SUPPORTING TYPES
// ============================================

export interface RegencyStats {
  regencyName: string;
  totalVillages: number;
  totalPopulation: number;
  avgIdmScore: number;
  statusCounts: {
    mandiri:          number;
    maju:             number;
    berkembang:       number;
    tertinggal:       number;
    sangatTertinggal: number;
  };
}

export interface IdmStatusCount {
  status: IDMStatus;
  count: number;
}
