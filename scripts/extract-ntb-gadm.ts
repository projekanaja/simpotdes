import * as fs from 'fs';
import * as path from 'path';

interface GadmFeature {
  type: 'Feature';
  properties: {
    GID_4: string;
    GID_0: string;
    COUNTRY: string;
    GID_1: string;
    NAME_1: string; // Province
    GID_2: string;
    NAME_2: string; // Regency/City
    GID_3: string;
    NAME_3: string; // District
    NAME_4: string; // Village
    VARNAME_4: string;
    TYPE_4: string; // Desa/Kelurahan
    ENGTYPE_4: string;
    CC_4: string; // Code
  };
  geometry: {
    type: string;
    coordinates: number[][][][];
  };
}

interface GeoJsonCollection {
  type: 'FeatureCollection';
  name: string;
  crs: any;
  features: GadmFeature[];
}

// NTB kabupaten groupings
const LOMBOK_REGENCIES = [
  'LombokBarat', 'LombokTengah', 'LombokTimur', 'LombokUtara', 'Mataram'
];

const SUMBAWA_REGENCIES = [
  'Sumbawa', 'SumbawaBarat'
];

const DOMPU_REGENCIES = [
  'Dompu'
];

const BIMA_REGENCIES = [
  'Bima', 'KotaBima'
];

async function extractNTBGeoJson() {
  const dataDir = path.join(__dirname, '..', 'data');
  const inputFile = path.join(dataDir, 'gadm41_IDN_4.json');
  
  console.log('📂 Reading GADM data file...');
  const rawData = fs.readFileSync(inputFile, 'utf-8');
  const gadmData: GeoJsonCollection = JSON.parse(rawData);
  
  console.log(`📊 Total features in GADM: ${gadmData.features.length}`);
  
  // Filter NTB features
  const ntbFeatures = gadmData.features.filter(
    f => f.properties.NAME_1 === 'NusaTenggaraBarat'
  );
  
  console.log(`📍 NTB features found: ${ntbFeatures.length}`);
  
  // Transform features to match existing format
  const transformFeature = (f: GadmFeature) => ({
    type: 'Feature' as const,
    properties: {
      NAMOBJ: f.properties.NAME_4,
      WADMKC: f.properties.NAME_3, // District
      WADMKK: f.properties.NAME_2, // Regency
      WADMPR: 'Nusa Tenggara Barat',
      KDEPUM: f.properties.CC_4,
      KDBBPS: f.properties.GID_4,
      KDCBPS: f.properties.GID_3,
      KDCPUM: f.properties.GID_2,
      TIESSION: f.properties.TYPE_4,
      RESSION: '',
      LUAS: 0, // Can calculate later if needed
      SHAPE_Leng: 0,
      SHAPE_Area: 0
    },
    geometry: f.geometry
  });
  
  // Create NTB GeoJSON
  const ntbGeoJson = {
    type: 'FeatureCollection' as const,
    name: 'NTB_desa_gadm',
    crs: gadmData.crs,
    features: ntbFeatures.map(transformFeature)
  };
  
  // Save NTB
  const ntbOutputFile = path.join(dataDir, 'ntb_desa_gadm.geojson');
  fs.writeFileSync(ntbOutputFile, JSON.stringify(ntbGeoJson, null, 2));
  console.log(`✅ Saved: ${ntbOutputFile} (${ntbFeatures.length} villages)`);
  
  // Split by region
  const lombokFeatures = ntbFeatures.filter(f => 
    LOMBOK_REGENCIES.includes(f.properties.NAME_2)
  );
  const sumbawaFeatures = ntbFeatures.filter(f => 
    SUMBAWA_REGENCIES.includes(f.properties.NAME_2)
  );
  const dompuFeatures = ntbFeatures.filter(f => 
    DOMPU_REGENCIES.includes(f.properties.NAME_2)
  );
  const bimaFeatures = ntbFeatures.filter(f => 
    BIMA_REGENCIES.includes(f.properties.NAME_2)
  );
  
  // Save Lombok
  const lombokGeoJson = {
    type: 'FeatureCollection' as const,
    name: 'lombok_desa_gadm',
    crs: gadmData.crs,
    features: lombokFeatures.map(transformFeature)
  };
  const lombokOutputFile = path.join(dataDir, 'lombok_desa_gadm.geojson');
  fs.writeFileSync(lombokOutputFile, JSON.stringify(lombokGeoJson, null, 2));
  console.log(`✅ Saved: ${lombokOutputFile} (${lombokFeatures.length} villages)`);
  
  // Save Sumbawa
  const sumbawaGeoJson = {
    type: 'FeatureCollection' as const,
    name: 'sumbawa_desa_gadm',
    crs: gadmData.crs,
    features: sumbawaFeatures.map(transformFeature)
  };
  const sumbawaOutputFile = path.join(dataDir, 'sumbawa_desa_gadm.geojson');
  fs.writeFileSync(sumbawaOutputFile, JSON.stringify(sumbawaGeoJson, null, 2));
  console.log(`✅ Saved: ${sumbawaOutputFile} (${sumbawaFeatures.length} villages)`);
  
  // Save Dompu
  const dompuGeoJson = {
    type: 'FeatureCollection' as const,
    name: 'dompu_desa_gadm',
    crs: gadmData.crs,
    features: dompuFeatures.map(transformFeature)
  };
  const dompuOutputFile = path.join(dataDir, 'dompu_desa_gadm.geojson');
  fs.writeFileSync(dompuOutputFile, JSON.stringify(dompuGeoJson, null, 2));
  console.log(`✅ Saved: ${dompuOutputFile} (${dompuFeatures.length} villages)`);
  
  // Save Bima
  const bimaGeoJson = {
    type: 'FeatureCollection' as const,
    name: 'bima_desa_gadm',
    crs: gadmData.crs,
    features: bimaFeatures.map(transformFeature)
  };
  const bimaOutputFile = path.join(dataDir, 'bima_desa_gadm.geojson');
  fs.writeFileSync(bimaOutputFile, JSON.stringify(bimaGeoJson, null, 2));
  console.log(`✅ Saved: ${bimaOutputFile} (${bimaFeatures.length} villages)`);
  
  // Print summary
  console.log('\n📊 Summary:');
  console.log('==========================================');
  console.log(`Total NTB: ${ntbFeatures.length} desa/kelurahan`);
  console.log(`- Lombok (5 kab/kota): ${lombokFeatures.length}`);
  console.log(`- Sumbawa (2 kab): ${sumbawaFeatures.length}`);
  console.log(`- Dompu: ${dompuFeatures.length}`);
  console.log(`- Bima (kab + kota): ${bimaFeatures.length}`);
  console.log('==========================================');
  
  // Print breakdown by regency
  console.log('\n📍 Breakdown by Kabupaten/Kota:');
  const regencyCounts = new Map<string, number>();
  ntbFeatures.forEach(f => {
    const count = regencyCounts.get(f.properties.NAME_2) || 0;
    regencyCounts.set(f.properties.NAME_2, count + 1);
  });
  
  regencyCounts.forEach((count, regency) => {
    console.log(`  ${regency}: ${count} desa/kelurahan`);
  });
}

extractNTBGeoJson().catch(console.error);
