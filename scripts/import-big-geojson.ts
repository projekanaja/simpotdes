/**
 * Import BIG GeoJSON data to database
 * 
 * This script imports village boundary data from BIG (Badan Informasi Geospasial)
 * into the SIMPOTDES database.
 * 
 * Usage: bun run scripts/import-big-geojson.ts
 */

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient, IDMStatus } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

// Database connection
const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/simpotdes?schema=public";
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// GeoJSON types
interface BIGFeature {
  type: "Feature";
  properties: {
    NAMOBJ: string;        // Nama objek
    FCODE: string;         // Feature Code
    REMARK: string;        // Catatan
    METADATA: string;      // Metadata referensi
    SRS_ID: string;        // Sistem Referensi Spasial
    KDBBPS: string | null; // Kode BPS Kabupaten
    KDCBPS: string | null; // Kode BPS Kecamatan
    KDCPUM: string;        // Kode PUM Kecamatan
    KDEBPS: string | null; // Kode BPS Desa
    KDEPUM: string;        // Kode PUM Desa
    KDPBPS: string | null; // Kode BPS Provinsi
    KDPKAB: string;        // Kode Kabupaten
    KDPPUM: string;        // Kode PUM Provinsi
    LUASWH: number;        // Luas (Hektar)
    TIPADM: number;        // Tipe Administrasi (1=Desa, 2=Kelurahan)
    WADMKC: string;        // Nama Kecamatan
    WADMKD: string;        // Nama Desa/Kelurahan
    WADMKK: string;        // Nama Kabupaten/Kota
    WADMPR: string;        // Nama Provinsi
    WIADKC: string | null; // Wilayah Administrasi Kecamatan (alt)
    WIADKK: string | null; // Wilayah Administrasi Kabupaten (alt)
    WIADPR: string | null; // Wilayah Administrasi Provinsi (alt)
    WIADKD: string | null; // Wilayah Administrasi Desa (alt)
    UUPP: string;          // Referensi UU/PP
    Shape_Length: number;  // Keliling (derajat)
    Shape_Area: number;    // Luas (derajat²)
    [key: string]: unknown;
  };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

interface BIGGeoJSON {
  type: "FeatureCollection";
  features: BIGFeature[];
}

/**
 * Calculate centroid of a polygon
 */
function calculateCentroid(coordinates: number[][][]): { lat: number; lng: number } {
  // Simple centroid calculation (average of all points in first ring)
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
 * Convert GeoJSON geometry to WKT for PostGIS
 */
function geometryToWKT(geometry: BIGFeature['geometry']): string {
  if (geometry.type === "Polygon") {
    const rings = (geometry.coordinates as number[][][]).map(ring => {
      return ring.map(point => `${point[0]} ${point[1]}`).join(', ');
    });
    return `POLYGON((${rings.join('), (')}))`;
  } else if (geometry.type === "MultiPolygon") {
    const polygons = (geometry.coordinates as number[][][][]).map(polygon => {
      const rings = polygon.map(ring => {
        return ring.map(point => `${point[0]} ${point[1]}`).join(', ');
      });
      return `((${rings.join('), (')}))`;
    });
    return `MULTIPOLYGON(${polygons.join(', ')})`;
  }
  throw new Error(`Unsupported geometry type: ${geometry.type}`);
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
function getTipeAdministrasi(tipadm: number): string {
  return tipadm === 2 ? 'KELURAHAN' : 'DESA';
}

/**
 * Import GeoJSON file to database
 */
async function importGeoJSON(filePath: string) {
  console.log(`📂 Reading GeoJSON from: ${filePath}`);
  
  const fileContent = fs.readFileSync(filePath, 'utf-8');
  const geojson: BIGGeoJSON = JSON.parse(fileContent);
  
  console.log(`📊 Found ${geojson.features.length} features`);
  
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let errors = 0;
  
  for (const feature of geojson.features) {
    const props = feature.properties;
    // Prefer KDEPUM as ID (always available), fallback to KDEBPS
    const villageId = props.KDEPUM || props.KDEBPS;
    
    if (!villageId) {
      console.warn(`⚠️ Skipping feature without ID: ${props.WADMKD}`);
      skipped++;
      continue;
    }
    
    try {
      const wkt = geometryToWKT(feature.geometry);
      const centroid = feature.geometry.type === "Polygon" 
        ? calculateCentroid(feature.geometry.coordinates as number[][][])
        : calculateCentroid((feature.geometry.coordinates as number[][][][])[0]);
      
      // Convert luas hektar to km² (1 km² = 100 hektar)
      const areaKm2 = props.LUASWH / 100;
      
      // Check if already exists
      const existing = await prisma.village.findUnique({
        where: { id: villageId }
      });
      
      if (existing) {
        // Update all fields
        await prisma.$executeRawUnsafe(`
          UPDATE "Village" 
          SET 
            name = ${escapeSQL(props.WADMKD)},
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
            "luasHektar" = ${props.LUASWH},
            "shapeLength" = ${props.Shape_Length},
            "shapeArea" = ${props.Shape_Area},
            "centerLat" = ${centroid.lat},
            "centerLng" = ${centroid.lng},
            geometry = ST_GeomFromText('${wkt}', 4326),
            "updatedAt" = NOW()
          WHERE id = '${villageId}'
        `);
        
        updated++;
        console.log(`🔄 Updated: ${props.WADMKD}`);
      } else {
        // Insert new village with all fields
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
            '${villageId}',
            ${escapeSQL(props.WADMKD)},
            ${escapeSQL(props.WADMKC)},
            ${escapeSQL(props.WADMKK)},
            ${escapeSQL(props.WADMPR)},
            ${escapeSQL(props.KDEBPS)},
            ${escapeSQL(props.KDEPUM)},
            ${escapeSQL(props.KDCBPS)},
            ${escapeSQL(props.KDCPUM)},
            ${escapeSQL(props.KDBBPS)},
            ${escapeSQL(props.KDPKAB)},
            ${escapeSQL(props.KDPBPS)},
            ${escapeSQL(props.KDPPUM)},
            ${escapeSQL(props.FCODE)},
            ${escapeSQL(props.REMARK)},
            ${escapeSQL(props.METADATA)},
            ${escapeSQL(props.SRS_ID)},
            ${escapeSQL(props.UUPP)},
            '${getTipeAdministrasi(props.TIPADM)}',
            ${areaKm2},
            ${props.LUASWH},
            ${props.Shape_Length},
            ${props.Shape_Area},
            '${IDMStatus.BERKEMBANG}',
            ${centroid.lat},
            ${centroid.lng},
            ST_GeomFromText('${wkt}', 4326),
            NOW()
          )
        `);
        
        imported++;
        console.log(`✅ Imported: ${props.WADMKD} (${props.WADMKC}, ${props.WADMKK})`);
      }
    } catch (error) {
      console.error(`❌ Error importing ${props.WADMKD}:`, error);
      errors++;
    }
  }
  
  console.log('\n📈 Import Summary:');
  console.log(`   ✅ New imports: ${imported}`);
  console.log(`   🔄 Updated: ${updated}`);
  console.log(`   ⏭️ Skipped: ${skipped}`);
  console.log(`   ❌ Errors: ${errors}`);
}

// Main
async function main() {
  const geoJsonPath = path.join(process.cwd(), 'docs', 'lombok_desa.geojson');
  
  if (!fs.existsSync(geoJsonPath)) {
    console.error(`❌ File not found: ${geoJsonPath}`);
    console.log('Please export GeoJSON from BIG Geodatabase first.');
    process.exit(1);
  }
  
  try {
    await importGeoJSON(geoJsonPath);
    console.log('\n🎉 Import completed!');
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main();
