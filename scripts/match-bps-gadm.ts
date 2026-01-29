import * as fs from 'fs';
import * as path from 'path';

interface GeoJsonFeature {
  type: 'Feature';
  properties: Record<string, any>;
  geometry: {
    type: string;
    coordinates: any;
  };
}

interface GeoJsonCollection {
  type: 'FeatureCollection';
  name?: string;
  crs?: any;
  features: GeoJsonFeature[];
}

// Calculate centroid of a polygon/multipolygon
function calculateCentroid(geometry: any): [number, number] {
  let sumX = 0, sumY = 0, count = 0;
  
  function processCoords(coords: any) {
    if (typeof coords[0] === 'number') {
      // This is a point [lng, lat] or [lng, lat, z]
      sumX += coords[0];
      sumY += coords[1];
      count++;
    } else {
      // This is an array of coords
      for (const c of coords) {
        processCoords(c);
      }
    }
  }
  
  processCoords(geometry.coordinates);
  
  return count > 0 ? [sumX / count, sumY / count] : [0, 0];
}

// Calculate distance between two points (Haversine formula in km)
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function matchBpsGadm() {
  const dataDir = path.join(__dirname, '..', 'data');
  const outputDir = path.join(dataDir, 'match');
  
  // Create output directory
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  console.log('📂 Loading BPS data (ntb_desa.geojson)...');
  const bpsData: GeoJsonCollection = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'ntb_desa.geojson'), 'utf-8')
  );
  console.log(`   Found ${bpsData.features.length} features`);
  
  console.log('📂 Loading GADM data (gadm/ntb_desa_gadm.geojson)...');
  const gadmData: GeoJsonCollection = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'gadm', 'ntb_desa_gadm.geojson'), 'utf-8')
  );
  console.log(`   Found ${gadmData.features.length} features`);
  
  // Pre-calculate GADM centroids
  console.log('\n🔄 Calculating GADM centroids...');
  const gadmWithCentroids = gadmData.features.map(f => ({
    feature: f,
    centroid: calculateCentroid(f.geometry),
    matched: false
  }));
  
  // Process BPS features
  console.log('\n🔄 Matching BPS polygons with GADM info...\n');
  
  const matchedFeatures: GeoJsonFeature[] = [];
  const unmatchedFeatures: GeoJsonFeature[] = [];
  const matchReport: { bps: string; gadm: string; distance: number; bpsCentroid: [number, number]; gadmCentroid: [number, number] }[] = [];
  const swappedNames: { bpsName: string; gadmName: string; bpsCoord: [number, number]; gadmCoord: [number, number] }[] = [];
  
  const MAX_DISTANCE_KM = 5; // Maximum distance to consider a match (5km)
  
  for (const bpsFeature of bpsData.features) {
    const bpsCentroid = calculateCentroid(bpsFeature.geometry);
    const bpsName = bpsFeature.properties.NAMOBJ;
    const bpsDistrict = bpsFeature.properties.WADMKC;
    
    // Find closest GADM feature
    let closestGadm = null;
    let closestDistance = Infinity;
    let closestIdx = -1;
    
    for (let i = 0; i < gadmWithCentroids.length; i++) {
      const gadm = gadmWithCentroids[i];
      const distance = haversineDistance(
        bpsCentroid[1], bpsCentroid[0],
        gadm.centroid[1], gadm.centroid[0]
      );
      
      if (distance < closestDistance) {
        closestDistance = distance;
        closestGadm = gadm;
        closestIdx = i;
      }
    }
    
    if (closestGadm && closestDistance <= MAX_DISTANCE_KM) {
      // Match found - create new feature with BPS geometry + GADM info
      const gadmProps = closestGadm.feature.properties;
      
      // Check if names are different (potential swap)
      if (bpsName !== gadmProps.NAMOBJ) {
        swappedNames.push({
          bpsName: bpsName,
          gadmName: gadmProps.NAMOBJ,
          bpsCoord: bpsCentroid,
          gadmCoord: closestGadm.centroid
        });
      }
      
      const newFeature: GeoJsonFeature = {
        type: 'Feature',
        properties: {
          // Use GADM info for identification
          NAMOBJ: gadmProps.NAMOBJ,
          WADMKC: gadmProps.WADMKC,
          WADMKK: gadmProps.WADMKK,
          WADMPR: 'Nusa Tenggara Barat',
          // Keep some BPS metadata
          KDEPUM: gadmProps.KDEPUM || bpsFeature.properties.KDEPUM,
          KDBBPS: bpsFeature.properties.KDBBPS,
          KDCBPS: bpsFeature.properties.KDCBPS,
          KDEBPS: bpsFeature.properties.KDEBPS,
          LUASWH: bpsFeature.properties.LUASWH,
          TIPADM: bpsFeature.properties.TIPADM,
          // Match metadata
          _matched: true,
          _bps_original_name: bpsName,
          _gadm_matched_name: gadmProps.NAMOBJ,
          _match_distance_km: Math.round(closestDistance * 1000) / 1000,
          _name_changed: bpsName !== gadmProps.NAMOBJ
        },
        geometry: bpsFeature.geometry // Keep BPS detailed geometry
      };
      
      matchedFeatures.push(newFeature);
      gadmWithCentroids[closestIdx].matched = true;
      
      matchReport.push({
        bps: `${bpsName} (${bpsDistrict})`,
        gadm: `${gadmProps.NAMOBJ} (${gadmProps.WADMKC})`,
        distance: closestDistance,
        bpsCentroid,
        gadmCentroid: closestGadm.centroid
      });
    } else {
      // No match found - keep original BPS data
      const unmatchedFeature: GeoJsonFeature = {
        type: 'Feature',
        properties: {
          ...bpsFeature.properties,
          _matched: false,
          _closest_distance_km: closestDistance === Infinity ? null : Math.round(closestDistance * 1000) / 1000
        },
        geometry: bpsFeature.geometry
      };
      unmatchedFeatures.push(unmatchedFeature);
    }
  }
  
  // Check for unmatched GADM features (desa yang ada di GADM tapi tidak ter-match dengan BPS)
  console.log('\n🔍 Checking for unmatched GADM features...');
  const unmatchedGadm = gadmWithCentroids.filter(g => !g.matched);
  console.log(`   Found ${unmatchedGadm.length} GADM features not matched to BPS`);
  
  // Add unmatched GADM features with their original geometry
  const gadmOnlyFeatures: GeoJsonFeature[] = [];
  for (const gadm of unmatchedGadm) {
    const gadmFeature: GeoJsonFeature = {
      type: 'Feature',
      properties: {
        NAMOBJ: gadm.feature.properties.NAMOBJ,
        WADMKC: gadm.feature.properties.WADMKC,
        WADMKK: gadm.feature.properties.WADMKK,
        WADMPR: 'Nusa Tenggara Barat',
        KDEPUM: gadm.feature.properties.KDEPUM,
        TIPADM: gadm.feature.properties.TIESSION || 'Desa',
        _matched: true,
        _source: 'GADM_only',
        _note: 'Polygon dari GADM (tidak ada di BPS)'
      },
      geometry: gadm.feature.geometry
    };
    gadmOnlyFeatures.push(gadmFeature);
  }
  
  console.log(`   Added ${gadmOnlyFeatures.length} GADM-only features to results`);
  
  // Summary
  console.log('\n📊 MATCHING SUMMARY');
  console.log('==========================================');
  console.log(`Total BPS features: ${bpsData.features.length}`);
  console.log(`Total GADM features: ${gadmData.features.length}`);
  console.log(`✅ BPS matched to GADM: ${matchedFeatures.length}`);
  console.log(`📍 GADM only (not in BPS): ${gadmOnlyFeatures.length}`);
  console.log(`❌ Unmatched BPS (kept original): ${unmatchedFeatures.length}`);
  console.log(`🔄 Names changed: ${swappedNames.length}`);
  console.log(`📊 Total output: ${matchedFeatures.length + gadmOnlyFeatures.length + unmatchedFeatures.length}`);
  
  // Show name changes
  if (swappedNames.length > 0) {
    console.log('\n📝 NAME CHANGES (BPS → GADM):');
    console.log('------------------------------------------');
    swappedNames.slice(0, 30).forEach(s => {
      console.log(`  "${s.bpsName}" → "${s.gadmName}"`);
    });
    if (swappedNames.length > 30) {
      console.log(`  ... dan ${swappedNames.length - 30} perubahan lainnya`);
    }
  }
  
  // Create output GeoJSON - combined
  const outputGeoJson: GeoJsonCollection = {
    type: 'FeatureCollection',
    name: 'ntb_desa_matched',
    crs: bpsData.crs,
    features: [...matchedFeatures, ...gadmOnlyFeatures, ...unmatchedFeatures]
  };
  
  // Save combined file
  const outputFile = path.join(outputDir, 'ntb_desa_matched.geojson');
  fs.writeFileSync(outputFile, JSON.stringify(outputGeoJson, null, 2));
  console.log(`\n✅ Saved: ${outputFile}`);
  
  // Save matched only (BPS matched + GADM only)
  const matchedOnlyGeoJson: GeoJsonCollection = {
    type: 'FeatureCollection',
    name: 'ntb_desa_matched_only',
    crs: bpsData.crs,
    features: [...matchedFeatures, ...gadmOnlyFeatures]
  };
  const matchedOnlyFile = path.join(outputDir, 'ntb_desa_matched_only.geojson');
  fs.writeFileSync(matchedOnlyFile, JSON.stringify(matchedOnlyGeoJson, null, 2));
  console.log(`✅ Saved: ${matchedOnlyFile} (${matchedFeatures.length + gadmOnlyFeatures.length} features)`);
  
  // Save GADM only features
  if (gadmOnlyFeatures.length > 0) {
    const gadmOnlyGeoJson: GeoJsonCollection = {
      type: 'FeatureCollection',
      name: 'ntb_desa_gadm_only',
      crs: bpsData.crs,
      features: gadmOnlyFeatures
    };
    const gadmOnlyFile = path.join(outputDir, 'ntb_desa_gadm_only.geojson');
    fs.writeFileSync(gadmOnlyFile, JSON.stringify(gadmOnlyGeoJson, null, 2));
    console.log(`✅ Saved: ${gadmOnlyFile} (${gadmOnlyFeatures.length} features - dari GADM saja)`);
  }
  
  // Save unmatched
  if (unmatchedFeatures.length > 0) {
    const unmatchedGeoJson: GeoJsonCollection = {
      type: 'FeatureCollection',
      name: 'ntb_desa_unmatched',
      crs: bpsData.crs,
      features: unmatchedFeatures
    };
    const unmatchedFile = path.join(outputDir, 'ntb_desa_unmatched.geojson');
    fs.writeFileSync(unmatchedFile, JSON.stringify(unmatchedGeoJson, null, 2));
    console.log(`✅ Saved: ${unmatchedFile} (${unmatchedFeatures.length} features)`);
  }
  
  // Save name changes report
  const reportFile = path.join(outputDir, 'name_changes_report.json');
  fs.writeFileSync(reportFile, JSON.stringify({
    summary: {
      total_bps: bpsData.features.length,
      total_gadm: gadmData.features.length,
      matched: matchedFeatures.length,
      unmatched: unmatchedFeatures.length,
      names_changed: swappedNames.length
    },
    name_changes: swappedNames
  }, null, 2));
  console.log(`✅ Saved: ${reportFile}`);
  
  // Split by region (Lombok, Sumbawa, Dompu, Bima)
  console.log('\n📍 Splitting by region...');
  
  const lombokRegencies = ['Lombok Barat', 'Lombok Tengah', 'Lombok Timur', 'Lombok Utara', 'Mataram', 'LombokBarat', 'LombokTengah', 'LombokTimur', 'LombokUtara'];
  const sumbawaRegencies = ['Sumbawa', 'Sumbawa Barat', 'SumbawaBarat'];
  const dompuRegencies = ['Dompu'];
  const bimaRegencies = ['Bima', 'Kota Bima', 'KotaBima'];
  
  const allFeatures = [...matchedFeatures, ...gadmOnlyFeatures, ...unmatchedFeatures];
  
  const lombokFeatures = allFeatures.filter(f => 
    lombokRegencies.some(r => f.properties.WADMKK?.includes(r.replace(' ', '')) || f.properties.WADMKK === r)
  );
  const sumbawaFeatures = allFeatures.filter(f => 
    sumbawaRegencies.some(r => f.properties.WADMKK?.includes(r.replace(' ', '')) || f.properties.WADMKK === r)
  );
  const dompuFeatures = allFeatures.filter(f => 
    dompuRegencies.some(r => f.properties.WADMKK?.includes(r.replace(' ', '')) || f.properties.WADMKK === r)
  );
  const bimaFeatures = allFeatures.filter(f => 
    bimaRegencies.some(r => f.properties.WADMKK?.includes(r.replace(' ', '')) || f.properties.WADMKK === r)
  );
  
  // Save regional files (matched + unmatched)
  const regions = [
    { name: 'lombok', features: lombokFeatures, regencies: lombokRegencies },
    { name: 'sumbawa', features: sumbawaFeatures, regencies: sumbawaRegencies },
    { name: 'dompu', features: dompuFeatures, regencies: dompuRegencies },
    { name: 'bima', features: bimaFeatures, regencies: bimaRegencies }
  ];
  
  for (const region of regions) {
    if (region.features.length > 0) {
      // Save all (matched + unmatched)
      const regionGeoJson: GeoJsonCollection = {
        type: 'FeatureCollection',
        name: `${region.name}_desa_matched`,
        crs: bpsData.crs,
        features: region.features
      };
      const regionFile = path.join(outputDir, `${region.name}_desa_matched.geojson`);
      fs.writeFileSync(regionFile, JSON.stringify(regionGeoJson, null, 2));
      console.log(`✅ Saved: ${regionFile} (${region.features.length} features)`);
      
      // Save matched only
      const regionMatchedOnly = region.features.filter(f => f.properties._matched === true);
      if (regionMatchedOnly.length > 0) {
        const regionMatchedGeoJson: GeoJsonCollection = {
          type: 'FeatureCollection',
          name: `${region.name}_desa_matched_only`,
          crs: bpsData.crs,
          features: regionMatchedOnly
        };
        const regionMatchedFile = path.join(outputDir, `${region.name}_desa_matched_only.geojson`);
        fs.writeFileSync(regionMatchedFile, JSON.stringify(regionMatchedGeoJson, null, 2));
        console.log(`   ↳ ${region.name}_desa_matched_only.geojson (${regionMatchedOnly.length} matched)`);
      }
      
      // Save unmatched only
      const regionUnmatched = region.features.filter(f => f.properties._matched === false);
      if (regionUnmatched.length > 0) {
        const regionUnmatchedGeoJson: GeoJsonCollection = {
          type: 'FeatureCollection',
          name: `${region.name}_desa_unmatched`,
          crs: bpsData.crs,
          features: regionUnmatched
        };
        const regionUnmatchedFile = path.join(outputDir, `${region.name}_desa_unmatched.geojson`);
        fs.writeFileSync(regionUnmatchedFile, JSON.stringify(regionUnmatchedGeoJson, null, 2));
        console.log(`   ↳ ${region.name}_desa_unmatched.geojson (${regionUnmatched.length} unmatched)`);
      }
    }
  }
  
  // Verify Teruwai & Mertak fix
  console.log('\n🔍 VERIFIKASI TERUWAI & MERTAK:');
  console.log('------------------------------------------');
  const teruwaiMertak = matchedFeatures.filter(f => 
    f.properties.NAMOBJ === 'Teruwai' || f.properties.NAMOBJ === 'Mertak'
  );
  teruwaiMertak.forEach(f => {
    const centroid = calculateCentroid(f.geometry);
    console.log(`${f.properties.NAMOBJ}:`);
    console.log(`  Original BPS name: ${f.properties._bps_original_name}`);
    console.log(`  Centroid: ${centroid[0].toFixed(4)}, ${centroid[1].toFixed(4)}`);
    console.log(`  Match distance: ${f.properties._match_distance_km} km`);
    console.log(`  Name changed: ${f.properties._name_changed}`);
  });
  
  console.log('\n✅ DONE!');
}

matchBpsGadm().catch(console.error);
