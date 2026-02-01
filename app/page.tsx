/**
 * Homepage - SIMPOTDES Landing Page
 * Server Component - Only fetches data
 */

import { HomePage } from "./_components/HomePage";
import { 
  getCachedVillagesGeoJSON, 
  getCachedRegencyStats, 
  getCachedIdmDistribution 
} from "@/lib/cache/villages";

// ISR: Revalidate every 1 hour (matches cache TTL)
export const revalidate = 3600;

export default async function Page() {
  // Fetch data from cache (Server Component)
  const [geoJson, regencyStats, idmDistribution] = await Promise.all([
    getCachedVillagesGeoJSON(),
    getCachedRegencyStats(),
    getCachedIdmDistribution(),
  ]);

  // Calculate statistics from cached data
  const villageFeatures = geoJson.features ?? [];

  // Aggregate stats
  const totalVillages = regencyStats.reduce((sum, r) => sum + r.totalVillages, 0);
  const totalPopulation = regencyStats.reduce((sum, r) => sum + r.totalPopulation, 0);
  const mandiriCount = idmDistribution.find(d => d.status === 'MANDIRI')?.count ?? 0;

  // Pass all data to Client Component
  return (
    <HomePage
      villageFeatures={villageFeatures}
      totalVillages={totalVillages}
      totalPopulation={totalPopulation}
      mandiriCount={mandiriCount}
    />
  );
}
