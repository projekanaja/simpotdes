/**
 * Village Cache - Next.js built-in caching for village data
 */

import { unstable_cache } from 'next/cache';
import prisma from '@/lib/db';
import type { VillageFeature, IDMStatus } from '@/types/domain';
import type { RegencyStats, IdmStatusCount } from '@/types/repositories';

/**
 * Cached GeoJSON for map display - optimized query with simplified geometry
 * Revalidates every 1 hour
 */
export const getCachedVillagesGeoJSON = unstable_cache(
  async () => {
    // Optimized query: only essential fields + simplified geometry for faster rendering
    const result = await prisma.$queryRaw<Array<{
      id: string;
      name: string;
      districtName: string;
      regencyName: string;
      idmStatus: string;
      population: number;
      centerLat: number | null;
      centerLng: number | null;
      geojson: string | null;
    }>>`
      SELECT 
        id, 
        name, 
        "districtName", 
        "regencyName", 
        "idmStatus"::text, 
        population,
        "centerLat",
        "centerLng",
        ST_AsGeoJSON(
          ST_Simplify(geometry, 0.0005)
        ) as geojson
      FROM "Village"
      WHERE geometry IS NOT NULL
      ORDER BY name ASC
    `;

    const features: VillageFeature[] = result.map(row => ({
      type: 'Feature' as const,
      properties: {
        id: row.id,
        code: row.id,
        name: row.name,
        districtName: row.regencyName,
        subDistrictName: row.districtName,
        idmStatus: row.idmStatus as IDMStatus,
        idmScore: 0,
        population: row.population,
        area: 0,
        centerLat: row.centerLat ?? undefined,
        centerLng: row.centerLng ?? undefined,
      },
      geometry: row.geojson ? JSON.parse(row.geojson) : null,
    }));

    return {
      type: 'FeatureCollection' as const,
      features,
    };
  },
  ['villages-geojson'],
  {
    revalidate: 3600, // 1 hour
  }
);

/**
 * Cached regency statistics
 */
export const getCachedRegencyStats = unstable_cache(
  async (): Promise<RegencyStats[]> => {
    const stats = await prisma.$queryRaw<Array<{
      regencyName: string;
      totalVillages: bigint;
      totalPopulation: bigint;
      avgIdmScore: number;
      mandiri: bigint;
      miskinAbsolut: bigint;
      miskinExtreme: bigint;
    }>>`
      SELECT 
        "regencyName",
        COUNT(*) as "totalVillages",
        SUM(population) as "totalPopulation",
        AVG("idmScore") as "avgIdmScore",
        COUNT(*) FILTER (WHERE "idmStatus" = 'MANDIRI') as mandiri,
        COUNT(*) FILTER (WHERE "idmStatus" = 'MISKIN_ABSOLUT') as "miskinAbsolut",
        COUNT(*) FILTER (WHERE "idmStatus" = 'MISKIN_EXTREME') as "miskinExtreme"
      FROM "Village"
      GROUP BY "regencyName"
      ORDER BY "regencyName"
    `;

    return stats.map(s => ({
      regencyName: s.regencyName,
      totalVillages: Number(s.totalVillages),
      totalPopulation: Number(s.totalPopulation),
      avgIdmScore: s.avgIdmScore ?? 0,
      statusCounts: {
        mandiri: Number(s.mandiri),
        miskinAbsolut: Number(s.miskinAbsolut),
        miskinExtreme: Number(s.miskinExtreme),
      },
    }));
  },
  ['regency-stats'],
  {
    revalidate: 3600,
  }
);

/**
 * Cached IDM status distribution
 */
export const getCachedIdmDistribution = unstable_cache(
  async (): Promise<IdmStatusCount[]> => {
    const counts = await prisma.$queryRaw<Array<{
      idmStatus: string;
      count: bigint;
    }>>`
      SELECT "idmStatus"::text, COUNT(*) as count
      FROM "Village"
      GROUP BY "idmStatus"
    `;

    return counts.map(c => ({
      status: c.idmStatus as IDMStatus,
      count: Number(c.count),
    }));
  },
  ['idm-distribution'],
  {
    revalidate: 3600,
  }
);
