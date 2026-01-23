/**
 * Homepage - SIMPOTDES Landing Page
 * Server Component - Only fetches data
 */

import { HomePage } from "./_components/HomePage";
import { getVillagesGeoJSON, getRegencyStats, getIdmStatusDistribution } from "@/actions/village-actions";

// Force dynamic rendering - data must be fetched at runtime, not build time
// This is required because database is not available during Docker build
export const dynamic = 'force-dynamic';

export default async function Page() {
  // Fetch data from database (Server Component)
  const [geoJsonResult, statsResult, idmResult] = await Promise.all([
    getVillagesGeoJSON(),
    getRegencyStats(),
    getIdmStatusDistribution(),
  ]);

  // Calculate statistics from real data
  const villageFeatures = geoJsonResult.success ? geoJsonResult.data?.features ?? [] : [];
  const regencyStats = statsResult.success ? statsResult.data ?? [] : [];
  const idmDistribution = idmResult.success ? idmResult.data ?? [] : [];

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
