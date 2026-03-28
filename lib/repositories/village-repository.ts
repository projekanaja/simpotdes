/**
 * Village Repository - Implementation
 * Infrastructure layer that implements IVillageRepository
 */

import prisma from '@/lib/db';
import type { 
  IVillageRepository, 
  VillageDTO, 
  VillageFilter, 
  RegencyStats, 
  IdmStatusCount,
  PaginatedResult 
} from '@/types/repositories';
import type { VillageFeature, IDMStatus } from '@/types/domain';

/**
 * Prisma-based implementation of IVillageRepository
 */
export class VillageRepository implements IVillageRepository {
  
  async findAll(filter?: VillageFilter): Promise<VillageDTO[]> {
    const where: Record<string, unknown> = {};
    
    if (filter?.regencyName) {
      where.regencyName = filter.regencyName;
    }
    if (filter?.districtName) {
      where.districtName = filter.districtName;
    }
    if (filter?.idmStatus) {
      where.idmStatus = filter.idmStatus;
    }
    if (filter?.search) {
      where.name = { contains: filter.search, mode: 'insensitive' };
    }

    const villages = await prisma.village.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return villages.map(v => ({
      id: v.id,
      name: v.name,
      districtName: v.districtName,
      regencyName: v.regencyName,
      provinceName: v.provinceName,
      centerLat: v.centerLat,
      centerLng: v.centerLng,
      population: v.population,
      area: v.area,
      idmStatus: v.idmStatus,
      idmScore: v.idmScore,
      povertyRate: v.povertyRate,
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
    }));
  }

  /**
   * Find villages with pagination support
   */
  async findAllPaginated(filter?: VillageFilter): Promise<PaginatedResult<VillageDTO>> {
    const page = filter?.page || 1;
    const limit = filter?.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    
    if (filter?.regencyName) {
      where.regencyName = filter.regencyName;
    }
    if (filter?.districtName) {
      where.districtName = filter.districtName;
    }
    if (filter?.idmStatus) {
      where.idmStatus = filter.idmStatus;
    }
    if (filter?.search) {
      where.name = { contains: filter.search, mode: 'insensitive' };
    }

    const [villages, total] = await Promise.all([
      prisma.village.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.village.count({ where }),
    ]);

    return {
      data: villages.map(v => ({
        id: v.id,
        name: v.name,
        districtName: v.districtName,
        regencyName: v.regencyName,
        provinceName: v.provinceName,
        centerLat: v.centerLat,
        centerLng: v.centerLng,
        population: v.population,
        area: v.area,
        idmStatus: v.idmStatus,
        idmScore: v.idmScore,
        povertyRate: v.povertyRate,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string): Promise<VillageDTO | null> {
    const village = await prisma.village.findUnique({
      where: { id },
    });

    if (!village) return null;

    return {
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
    };
  }

  async findAllWithGeometry(filter?: VillageFilter): Promise<VillageFeature[]> {
    // Build WHERE clause
    const conditions: string[] = [];
    
    // Always filter for non-null geometry
    conditions.push(`geometry IS NOT NULL`);
    
    if (filter?.regencyName) {
      conditions.push(`"regencyName" = '${filter.regencyName}'`);
    }
    if (filter?.districtName) {
      conditions.push(`"districtName" = '${filter.districtName}'`);
    }
    if (filter?.idmStatus) {
      conditions.push(`"idmStatus" = '${filter.idmStatus}'`);
    }
    if (filter?.search) {
      conditions.push(`name ILIKE '%${filter.search}%'`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // Query with PostGIS ST_AsGeoJSON to convert geometry to GeoJSON
    const result = await prisma.$queryRawUnsafe<Array<{
      id: string;
      name: string;
      districtName: string;
      regencyName: string;
      idmStatus: string;
      idmScore: number | null;
      population: number;
      area: number;
      luasHektar: number | null;
      tipeAdministrasi: string;
      kodeBpsDesa: string | null;
      kodePumDesa: string | null;
      kodeBpsKecamatan: string | null;
      kodeBpsKabupaten: string | null;
      centerLat: number | null;
      centerLng: number | null;
      profileImage: string | null;
      geojson: string | null;
    }>>(
      `SELECT 
        id, 
        name, 
        "districtName", 
        "regencyName", 
        "idmStatus"::text, 
        "idmScore", 
        population, 
        area,
        "luasHektar",
        "tipeAdministrasi"::text,
        "kodeBpsDesa",
        "kodePumDesa",
        "kodeBpsKecamatan",
        "kodeBpsKabupaten",
        "centerLat",
        "centerLng",
        "profileImage",
        ST_AsGeoJSON(geometry) as geojson
      FROM "Village"
      ${whereClause}
      ORDER BY name ASC`
    );

    return result.map(row => ({
      type: 'Feature' as const,
      properties: {
        id: row.id,
        code: row.id,
        name: row.name,
        districtName: row.regencyName,
        subDistrictName: row.districtName,
        idmStatus: row.idmStatus as IDMStatus,
        idmScore: row.idmScore ?? 0,
        population: row.population,
        area: row.area,
        luasHektar: row.luasHektar ?? undefined,
        tipeAdministrasi: row.tipeAdministrasi as "DESA" | "KELURAHAN",
        kodeBpsDesa: row.kodeBpsDesa,
        kodePumDesa: row.kodePumDesa,
        kodeBpsKecamatan: row.kodeBpsKecamatan,
        kodeBpsKabupaten: row.kodeBpsKabupaten,
        centerLat: row.centerLat ?? undefined,
        centerLng: row.centerLng ?? undefined,
        profileImage: row.profileImage ?? undefined,
      },
      geometry: row.geojson ? JSON.parse(row.geojson) : null,
    }));
  }

  async getStatsByRegency(): Promise<RegencyStats[]> {
    const stats = await prisma.$queryRaw<Array<{
      regencyName: string;
      totalVillages: bigint;
      totalPopulation: bigint;
      avgIdmScore: number;
      mandiri: bigint;
      maju: bigint;
      berkembang: bigint;
      tertinggal: bigint;
      sangatTertinggal: bigint;
    }>>`
      SELECT 
        "regencyName",
        COUNT(*) as "totalVillages",
        SUM(population) as "totalPopulation",
        AVG("idmScore") as "avgIdmScore",
        COUNT(*) FILTER (WHERE "idmStatus" = 'MANDIRI') as mandiri,
        COUNT(*) FILTER (WHERE "idmStatus" = 'MAJU') as maju,
        COUNT(*) FILTER (WHERE "idmStatus" = 'BERKEMBANG') as berkembang,
        COUNT(*) FILTER (WHERE "idmStatus" = 'TERTINGGAL') as tertinggal,
        COUNT(*) FILTER (WHERE "idmStatus" = 'SANGAT_TERTINGGAL') as "sangatTertinggal"
      FROM "Village"
      GROUP BY "regencyName"
      ORDER BY "regencyName"
    `;

    return stats.map(s => ({
      regencyName: s.regencyName,
      totalVillages: Number(s.totalVillages),
      totalPopulation: Number(s.totalPopulation),
      avgIdmScore: s.avgIdmScore,
      statusCounts: {
        mandiri:          Number(s.mandiri),
        maju:             Number(s.maju),
        berkembang:       Number(s.berkembang),
        tertinggal:       Number(s.tertinggal),
        sangatTertinggal: Number(s.sangatTertinggal),
      },
    }));
  }

  async countByIdmStatus(): Promise<IdmStatusCount[]> {
    const counts = await prisma.$queryRaw<Array<{
      idmStatus: string;
      count: bigint;
    }>>`
      SELECT "idmStatus"::text, COUNT(*) as count
      FROM "Village"
      GROUP BY "idmStatus"
      ORDER BY count DESC
    `;

    return counts.map(c => ({
      status: c.idmStatus as IDMStatus,
      count: Number(c.count),
    }));
  }

  /**
   * Search villages by name with geometry (for map search autocomplete)
   */
  async searchWithGeometry(query: string, limit: number = 10): Promise<VillageFeature[]> {
    const result = await prisma.$queryRawUnsafe<Array<{
      id: string;
      name: string;
      districtName: string;
      regencyName: string;
      idmStatus: string;
      idmScore: number | null;
      population: number;
      area: number;
      luasHektar: number | null;
      tipeAdministrasi: string;
      centerLat: number | null;
      centerLng: number | null;
      profileImage: string | null;
      geojson: string | null;
    }>>(
      `SELECT 
        id, 
        name, 
        "districtName", 
        "regencyName", 
        "idmStatus"::text, 
        "idmScore", 
        population, 
        area,
        "luasHektar",
        "tipeAdministrasi"::text,
        "centerLat",
        "centerLng",
        "profileImage",
        ST_AsGeoJSON(geometry) as geojson
      FROM "Village"
      WHERE name ILIKE $1
      ORDER BY 
        CASE WHEN name ILIKE $2 THEN 0 ELSE 1 END,
        name ASC
      LIMIT $3`,
      `%${query}%`,
      `${query}%`,
      limit
    );

    return result.map(row => ({
      type: 'Feature' as const,
      properties: {
        id: row.id,
        code: row.id,
        name: row.name,
        districtName: row.regencyName,
        subDistrictName: row.districtName,
        idmStatus: row.idmStatus as IDMStatus,
        idmScore: row.idmScore ?? 0,
        population: row.population,
        area: row.area,
        luasHektar: row.luasHektar ?? undefined,
        tipeAdministrasi: row.tipeAdministrasi as "DESA" | "KELURAHAN",
        centerLat: row.centerLat ?? undefined,
        centerLng: row.centerLng ?? undefined,
        profileImage: row.profileImage ?? undefined,
      },
      geometry: row.geojson ? JSON.parse(row.geojson) : null,
    }));
  }
}

// Singleton instance
export const villageRepository = new VillageRepository();
