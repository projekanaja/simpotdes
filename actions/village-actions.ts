/**
 * Village Server Actions - Data fetching for Server Components
 * Application Layer - Use Cases
 */

'use server';

import { revalidatePath } from 'next/cache';
import { villageRepository } from '@/lib/repositories';
import type { VillageFilter, PaginatedResult, VillageDTO } from '@/types/repositories';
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
 * Fetch villages with pagination support
 */
export async function getVillagesPaginated(filter?: VillageFilter): Promise<{
  success: boolean;
  data?: PaginatedResult<VillageDTO>;
  error?: string;
}> {
  try {
    const result = await villageRepository.findAllPaginated(filter);
    return { success: true, data: result };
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

// ============================================
// VILLAGE CREATE & UPDATE ACTIONS
// ============================================

import prisma from '@/lib/db';
import type { TipeAdministrasi } from '@prisma/client';

export interface CreateVillageInput {
  id: string;
  name: string;
  districtName: string;
  regencyName: string;
  provinceName?: string;
  tipeAdministrasi?: TipeAdministrasi;
  kodeBpsDesa?: string | null;
  kodePumDesa?: string | null;
  kodeBpsKecamatan?: string | null;
  kodePumKecamatan?: string | null;
  kodeBpsKabupaten?: string | null;
  kodeKabupaten?: string | null;
  kodeBpsProvinsi?: string | null;
  kodePumProvinsi?: string | null;
  centerLat?: number | null;
  centerLng?: number | null;
  population?: number;
  area?: number;
  luasHektar?: number | null;
  idmStatus?: IDMStatus;
  idmScore?: number;
  povertyRate?: number | null;
  profileImage?: string | null;
}

export interface UpdateVillageInput extends Omit<CreateVillageInput, 'id'> {
  id?: string; // Not updateable but for reference
}

/**
 * Create a new village
 */
export async function createVillage(input: CreateVillageInput): Promise<{
  success: boolean;
  data?: VillageDTO;
  error?: string;
}> {
  try {
    // Validate required fields
    if (!input.id || !input.name || !input.districtName || !input.regencyName) {
      return { 
        success: false, 
        error: 'Kode Desa, Nama, Kecamatan, dan Kabupaten wajib diisi' 
      };
    }

    // Check if village with same ID already exists
    const existing = await prisma.village.findUnique({
      where: { id: input.id },
    });

    if (existing) {
      return { 
        success: false, 
        error: `Desa dengan kode ${input.id} sudah ada` 
      };
    }

    const village = await prisma.village.create({
      data: {
        id: input.id,
        name: input.name,
        districtName: input.districtName,
        regencyName: input.regencyName,
        provinceName: input.provinceName || 'Nusa Tenggara Barat',
        tipeAdministrasi: input.tipeAdministrasi || 'DESA',
        kodeBpsDesa: input.kodeBpsDesa || null,
        kodePumDesa: input.kodePumDesa || null,
        kodeBpsKecamatan: input.kodeBpsKecamatan || null,
        kodePumKecamatan: input.kodePumKecamatan || null,
        kodeBpsKabupaten: input.kodeBpsKabupaten || null,
        kodeKabupaten: input.kodeKabupaten || null,
        kodeBpsProvinsi: input.kodeBpsProvinsi || null,
        kodePumProvinsi: input.kodePumProvinsi || null,
        centerLat: input.centerLat ?? null,
        centerLng: input.centerLng ?? null,
        population: input.population || 0,
        area: input.area || 0,
        luasHektar: input.luasHektar ?? null,
        idmStatus: input.idmStatus || 'MANDIRI',
        idmScore: input.idmScore || 0,
        povertyRate: input.povertyRate ?? null,
        profileImage: input.profileImage ?? null,
      },
    });

    // Invalidate cache setelah create
    revalidatePath('/');

    return {
      success: true,
      data: {
        id: village.id,
        name: village.name,
        districtName: village.districtName,
        regencyName: village.regencyName,
        provinceName: village.provinceName,
        centerLat: village.centerLat,
        centerLng: village.centerLng,
        population: village.population,
        area: village.area,
        idmStatus: village.idmStatus,
        idmScore: village.idmScore,
        povertyRate: village.povertyRate,
        createdAt: village.createdAt,
        updatedAt: village.updatedAt,
      },
    };
  } catch (error) {
    console.error('Error creating village:', error);
    return { success: false, error: 'Gagal membuat data desa' };
  }
}

/**
 * Update an existing village
 */
export async function updateVillage(
  id: string, 
  input: UpdateVillageInput
): Promise<{
  success: boolean;
  data?: VillageDTO;
  error?: string;
}> {
  try {
    // Validate required fields
    if (!input.name || !input.districtName || !input.regencyName) {
      return { 
        success: false, 
        error: 'Nama, Kecamatan, dan Kabupaten wajib diisi' 
      };
    }

    // Check if village exists
    const existing = await prisma.village.findUnique({
      where: { id },
    });

    if (!existing) {
      return { 
        success: false, 
        error: `Desa dengan kode ${id} tidak ditemukan` 
      };
    }

    const village = await prisma.village.update({
      where: { id },
      data: {
        name: input.name,
        districtName: input.districtName,
        regencyName: input.regencyName,
        provinceName: input.provinceName || existing.provinceName,
        tipeAdministrasi: input.tipeAdministrasi || existing.tipeAdministrasi,
        kodeBpsDesa: input.kodeBpsDesa ?? existing.kodeBpsDesa,
        kodePumDesa: input.kodePumDesa ?? existing.kodePumDesa,
        kodeBpsKecamatan: input.kodeBpsKecamatan ?? existing.kodeBpsKecamatan,
        kodePumKecamatan: input.kodePumKecamatan ?? existing.kodePumKecamatan,
        kodeBpsKabupaten: input.kodeBpsKabupaten ?? existing.kodeBpsKabupaten,
        kodeKabupaten: input.kodeKabupaten ?? existing.kodeKabupaten,
        kodeBpsProvinsi: input.kodeBpsProvinsi ?? existing.kodeBpsProvinsi,
        kodePumProvinsi: input.kodePumProvinsi ?? existing.kodePumProvinsi,
        centerLat: input.centerLat ?? existing.centerLat,
        centerLng: input.centerLng ?? existing.centerLng,
        population: input.population ?? existing.population,
        area: input.area ?? existing.area,
        luasHektar: input.luasHektar ?? existing.luasHektar,
        idmStatus: input.idmStatus || existing.idmStatus,
        idmScore: input.idmScore ?? existing.idmScore,
        povertyRate: input.povertyRate ?? existing.povertyRate,
        profileImage: input.profileImage ?? existing.profileImage,
      },
    });

    // Invalidate cache setelah update
    revalidatePath('/');

    return {
      success: true,
      data: {
        id: village.id,
        name: village.name,
        districtName: village.districtName,
        regencyName: village.regencyName,
        provinceName: village.provinceName,
        centerLat: village.centerLat,
        centerLng: village.centerLng,
        population: village.population,
        area: village.area,
        idmStatus: village.idmStatus,
        idmScore: village.idmScore,
        povertyRate: village.povertyRate,
        createdAt: village.createdAt,
        updatedAt: village.updatedAt,
      },
    };
  } catch (error) {
    console.error('Error updating village:', error);
    return { success: false, error: 'Gagal memperbarui data desa' };
  }
}

/**
 * Delete a village
 */
export async function deleteVillage(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Check if village exists
    const existing = await prisma.village.findUnique({
      where: { id },
    });

    if (!existing) {
      return { 
        success: false, 
        error: `Desa dengan kode ${id} tidak ditemukan` 
      };
    }

    await prisma.village.delete({
      where: { id },
    });

    return { success: true };
  } catch (error) {
    console.error('Error deleting village:', error);
    return { success: false, error: 'Gagal menghapus data desa' };
  }
}

/**
 * Get full village details for editing
 */
export async function getVillageFullDetails(id: string): Promise<{
  success: boolean;
  data?: {
    id: string;
    name: string;
    districtName: string;
    regencyName: string;
    provinceName: string;
    tipeAdministrasi: TipeAdministrasi;
    kodeBpsDesa: string | null;
    kodePumDesa: string | null;
    kodeBpsKecamatan: string | null;
    kodePumKecamatan: string | null;
    kodeBpsKabupaten: string | null;
    kodeKabupaten: string | null;
    kodeBpsProvinsi: string | null;
    kodePumProvinsi: string | null;
    centerLat: number | null;
    centerLng: number | null;
    population: number;
    area: number;
    luasHektar: number | null;
    idmStatus: IDMStatus;
    idmScore: number;
    povertyRate: number | null;
    profileImage: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  error?: string;
}> {
  try {
    const village = await prisma.village.findUnique({
      where: { id },
    });

    if (!village) {
      return { 
        success: false, 
        error: `Desa dengan kode ${id} tidak ditemukan` 
      };
    }

    return {
      success: true,
      data: {
        id: village.id,
        name: village.name,
        districtName: village.districtName,
        regencyName: village.regencyName,
        provinceName: village.provinceName,
        tipeAdministrasi: village.tipeAdministrasi,
        kodeBpsDesa: village.kodeBpsDesa,
        kodePumDesa: village.kodePumDesa,
        kodeBpsKecamatan: village.kodeBpsKecamatan,
        kodePumKecamatan: village.kodePumKecamatan,
        kodeBpsKabupaten: village.kodeBpsKabupaten,
        kodeKabupaten: village.kodeKabupaten,
        kodeBpsProvinsi: village.kodeBpsProvinsi,
        kodePumProvinsi: village.kodePumProvinsi,
        centerLat: village.centerLat,
        centerLng: village.centerLng,
        population: village.population,
        area: village.area,
        luasHektar: village.luasHektar,
        idmStatus: village.idmStatus,
        idmScore: village.idmScore,
        povertyRate: village.povertyRate,
        profileImage: village.profileImage,
        createdAt: village.createdAt,
        updatedAt: village.updatedAt,
      },
    };
  } catch (error) {
    console.error('Error fetching village details:', error);
    return { success: false, error: 'Gagal mengambil data desa' };
  }
}
