/**
 * BIG Sync Actions - Server Actions untuk sinkronisasi data dari BIG Geoservices
 * Menangani proses upsert (insert/update) ke database PostGIS
 */

"use server";

import prisma from "@/lib/db";
import type { BIGGeoJSONFeature } from "@/services/big-geoservices";

interface PageSyncResult {
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
}

/**
 * Hapus dimensi Z dari koordinat GeoJSON (3D → 2D)
 * PostGIS memerlukan koordinat 2D untuk operasi standar
 */
function stripZ(coords: unknown): unknown {
  if (!Array.isArray(coords)) return coords;
  if (typeof coords[0] === "number") return [coords[0], coords[1]];
  return coords.map(stripZ);
}

/**
 * Hitung centroid sederhana dari ring luar polygon
 */
function centroidFromRing(ring: number[][]): { lat: number; lng: number } {
  let sumLat = 0;
  let sumLng = 0;
  for (const pt of ring) {
    sumLng += pt[0];
    sumLat += pt[1];
  }
  return { lat: sumLat / ring.length, lng: sumLng / ring.length };
}

/**
 * Escape nilai untuk raw SQL (mencegah SQL injection pada string literals)
 */
function esc(val: string | null | undefined): string {
  if (val === null || val === undefined) return "NULL";
  return `'${String(val).replace(/'/g, "''")}'`;
}

/**
 * Proses satu halaman fitur GeoJSON dari BIG dan simpan ke database.
 * Dipanggil oleh API route /api/big-sync secara iteratif per halaman.
 */
export async function syncBIGPage(
  features: BIGGeoJSONFeature[]
): Promise<PageSyncResult> {
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const feature of features) {
    const p = feature.properties;

    // Validasi wajib
    const villageId = p.KDEPUM || p.KDEBPS;
    const villageName = p.WADMKD || p.NAMOBJ;

    if (!villageId) {
      errors.push(`Dilewati: tidak ada KDEPUM/KDEBPS (OBJECTID: ${p.OBJECTID})`);
      skipped++;
      continue;
    }
    if (!villageName) {
      errors.push(`Dilewati: tidak ada nama desa untuk ${villageId}`);
      skipped++;
      continue;
    }

    const geomType = feature.geometry?.type;
    if (geomType !== "Polygon" && geomType !== "MultiPolygon") {
      errors.push(`Dilewati: geometri tidak valid (${geomType}) untuk ${villageId}`);
      skipped++;
      continue;
    }

    // Validasi bahwa data masih dalam scope NTB
    if (p.KDPBPS && !p.KDPBPS.startsWith("52")) {
      errors.push(`Dilewati: bukan wilayah NTB (KDPBPS: ${p.KDPBPS}) untuk ${villageId}`);
      skipped++;
      continue;
    }

    try {
      // Normalisasi geometri: Polygon → MultiPolygon, strip dimensi Z
      let geom = feature.geometry;
      if (geom.type === "Polygon") {
        geom = { type: "MultiPolygon", coordinates: [geom.coordinates as number[][][]] };
      }
      geom = { type: geom.type, coordinates: stripZ(geom.coordinates) } as typeof geom;

      // Hitung centroid dari ring pertama polygon pertama
      const firstRing = (geom.coordinates as number[][][][])[0][0];
      const centroid = centroidFromRing(firstRing);

      const areaKm2 = (p.LUASWH ?? 0) / 100;
      const tipeAdm = p.TIPADM === 2 ? "KELURAHAN" : "DESA";
      const geoJsonStr = JSON.stringify(geom);

      const existing = await prisma.village.findUnique({ where: { id: villageId } });

      if (existing) {
        await prisma.$executeRawUnsafe(`
          UPDATE "Village" SET
            name              = ${esc(villageName)},
            "districtName"    = ${esc(p.WADMKC)},
            "regencyName"     = ${esc(p.WADMKK)},
            "provinceName"    = ${esc(p.WADMPR)},
            "kodeBpsDesa"     = ${esc(p.KDEBPS)},
            "kodePumDesa"     = ${esc(p.KDEPUM)},
            "kodeBpsKecamatan"= ${esc(p.KDCBPS)},
            "kodePumKecamatan"= ${esc(p.KDCPUM)},
            "kodeBpsKabupaten"= ${esc(p.KDBBPS)},
            "kodeKabupaten"   = ${esc(p.KDPKAB)},
            "kodeBpsProvinsi" = ${esc(p.KDPBPS)},
            "kodePumProvinsi" = ${esc(p.KDPPUM)},
            fcode             = ${esc(p.FCODE)},
            remark            = ${esc(p.REMARK)},
            metadata          = ${esc(p.METADATA)},
            "srsId"           = ${esc(p.SRS_ID)},
            uupp              = ${esc(p.UUPP)},
            "tipeAdministrasi"= '${tipeAdm}',
            area              = ${areaKm2},
            "luasHektar"      = ${p.LUASWH ?? 0},
            "centerLat"       = ${centroid.lat},
            "centerLng"       = ${centroid.lng},
            geometry          = ST_SetSRID(ST_GeomFromGeoJSON($1), 4326),
            "updatedAt"       = NOW()
          WHERE id = $2
        `, geoJsonStr, villageId);
        updated++;
      } else {
        await prisma.$executeRawUnsafe(`
          INSERT INTO "Village" (
            id, name, "districtName", "regencyName", "provinceName",
            "kodeBpsDesa", "kodePumDesa", "kodeBpsKecamatan", "kodePumKecamatan",
            "kodeBpsKabupaten", "kodeKabupaten", "kodeBpsProvinsi", "kodePumProvinsi",
            fcode, remark, metadata, "srsId", uupp,
            "tipeAdministrasi", area, "luasHektar",
            "idmStatus", "centerLat", "centerLng",
            geometry, "updatedAt"
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9,
            $10, $11, $12, $13,
            $14, $15, $16, $17, $18,
            $19, $20, $21,
            'MANDIRI', $22, $23,
            ST_SetSRID(ST_GeomFromGeoJSON($24), 4326),
            NOW()
          )
        `,
          villageId, villageName, p.WADMKC ?? null, p.WADMKK ?? null, p.WADMPR ?? "Nusa Tenggara Barat",
          p.KDEBPS ?? null, p.KDEPUM ?? null, p.KDCBPS ?? null, p.KDCPUM ?? null,
          p.KDBBPS ?? null, p.KDPKAB ?? null, p.KDPBPS ?? null, p.KDPPUM ?? null,
          p.FCODE ?? null, p.REMARK ?? null, p.METADATA ?? null, p.SRS_ID ?? null, p.UUPP ?? null,
          tipeAdm, areaKm2, p.LUASWH ?? 0,
          centroid.lat, centroid.lng,
          geoJsonStr
        );
        imported++;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      errors.push(`Gagal ${villageId} (${villageName}): ${msg}`);
      skipped++;
    }
  }

  return { imported, updated, skipped, errors };
}

/**
 * Ambil statistik geometri desa untuk ditampilkan di halaman sinkronisasi
 */
export async function getBIGSyncStats() {
  try {
    const [total, withGeom] = await Promise.all([
      prisma.village.count(),
      prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*) AS count FROM "Village" WHERE geometry IS NOT NULL
      `.then((r) => Number(r[0].count)),
    ]);

    const byKabupaten = await prisma.village.groupBy({
      by: ["regencyName"],
      _count: { id: true },
      orderBy: { regencyName: "asc" },
    });

    return {
      success: true,
      data: {
        totalVillages: total,
        withGeometry: withGeom,
        withoutGeometry: total - withGeom,
        coveragePercent: total > 0 ? Math.round((withGeom / total) * 100) : 0,
        byKabupaten: byKabupaten.map((k) => ({
          name: k.regencyName,
          count: k._count.id,
        })),
      },
    };
  } catch {
    return { success: false, data: null };
  }
}
