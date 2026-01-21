import fs from 'fs';

const data = JSON.parse(fs.readFileSync('docs/lombok_desa.geojson', 'utf-8'));

console.log('Total features:', data.features.length);
console.log('\n=== Sample Properties (first feature) ===');
console.log(JSON.stringify(data.features[0].properties, null, 2));

console.log('\n=== All Property Keys ===');
const allKeys = new Set<string>();
data.features.forEach((f: { properties: Record<string, unknown> }) => {
  Object.keys(f.properties).forEach(k => allKeys.add(k));
});
console.log([...allKeys].join(', '));
