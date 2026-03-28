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
    const result = await prisma.$queryRaw<Array<{
      id: string;
      name: string;
      districtName: string;
      regencyName: string;
      idmStatus: string;
      idmScore: number | null;
      iksScore: number | null;
      ikeScore: number | null;
      iklScore: number | null;
      idmYear: number | null;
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
    }>>`
      SELECT 
        id, 
        name, 
        "districtName", 
        "regencyName", 
        "idmStatus"::text,
        "idmScore",
        "iksScore",
        "ikeScore",
        "iklScore",
        "idmYear",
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
        ST_AsGeoJSON(ST_Simplify(geometry, 0.0005)) as geojson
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
        idmScore: row.idmScore ?? 0,
        iksScore: row.iksScore ?? undefined,
        ikeScore: row.ikeScore ?? undefined,
        iklScore: row.iklScore ?? undefined,
        idmYear: row.idmYear ?? undefined,
        population: row.population,
        area: row.area,
        luasHektar: row.luasHektar ?? undefined,
        tipeAdministrasi: (row.tipeAdministrasi ?? 'DESA') as 'DESA' | 'KELURAHAN',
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
      avgIdmScore: s.avgIdmScore ?? 0,
      statusCounts: {
        mandiri:          Number(s.mandiri),
        maju:             Number(s.maju),
        berkembang:       Number(s.berkembang),
        tertinggal:       Number(s.tertinggal),
        sangatTertinggal: Number(s.sangatTertinggal),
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
