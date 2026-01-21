/**
 * OpenStreetMap Boundary Service
 * Fetch administrative boundary polygons from OpenStreetMap/Nominatim
 * 
 * @see https://nominatim.openstreetmap.org/
 * @see https://wiki.openstreetmap.org/wiki/Nominatim
 */

import type { VillageFeature, VillageGeoJSONProperties } from "@/types";

/**
 * Nominatim search result
 */
interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  class: string;
  type: string;
  place_rank: number;
  importance: number;
  addresstype: string;
  name: string;
  display_name: string;
  boundingbox: [string, string, string, string];
  geojson?: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

/**
 * Fetch village boundary from OpenStreetMap Nominatim API
 * 
 * @param villageName - Nama desa (contoh: "Bunut Baok")
 * @param district - Nama kabupaten (contoh: "Lombok Tengah")
 * @returns GeoJSON Feature dengan polygon boundary
 * 
 * @example
 * const boundary = await fetchVillageBoundary("Bunut Baok", "Lombok Tengah");
 */
export async function fetchVillageBoundary(
  villageName: string,
  district?: string
): Promise<NominatimResult | null> {
  try {
    // Build search query - add Lombok context
    const query = district 
      ? `${villageName}, ${district}, Nusa Tenggara Barat, Indonesia`
      : `${villageName}, Lombok, Nusa Tenggara Barat, Indonesia`;
    
    console.log("[OSM] Searching for boundary:", query);
    
    const params = new URLSearchParams({
      q: query,
      format: "json",
      polygon_geojson: "1", // Request GeoJSON polygon
      addressdetails: "1",
      limit: "5", // Get more results to find one with geometry
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params}`,
      {
        headers: {
          // Required by Nominatim usage policy
          "User-Agent": "SIMPOTDES/1.0 (Village Mapping Application)",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Nominatim API error: ${response.status}`);
    }

    const results: NominatimResult[] = await response.json();
    
    console.log("[OSM] Found", results.length, "results");
    
    if (results.length === 0) {
      console.warn(`[OSM] No results found for: ${villageName}`);
      return null;
    }

    // Find the first result that has polygon geometry (not Point)
    const withPolygon = results.find(r => r.geojson && 
      (r.geojson.type === "Polygon" || r.geojson.type === "MultiPolygon")
    );
    
    if (withPolygon) {
      console.log("[OSM] Found result with polygon:", withPolygon.display_name);
      return withPolygon;
    }
    
    // No polygon found - return null (don't use bounding box as fallback)
    // Polygon boundaries should come from BIG database data
    console.log("[OSM] No polygon found for:", villageName);
    return null;
  } catch (error) {
    console.error(`[OSM] Failed to fetch boundary for ${villageName}:`, error);
    return null;
  }
}

/**
 * Convert Nominatim result to VillageFeature format
 */
export function nominatimToVillageFeature(
  result: NominatimResult,
  additionalProps?: Partial<VillageGeoJSONProperties>
): VillageFeature | null {
  if (!result.geojson) {
    console.warn(`No polygon data for: ${result.name}`);
    return null;
  }

  return {
    type: "Feature",
    properties: {
      id: result.osm_id.toString(),
      code: result.place_id.toString(),
      name: result.name,
      districtName: additionalProps?.districtName ?? "",
      subDistrictName: additionalProps?.subDistrictName ?? "",
      idmStatus: additionalProps?.idmStatus ?? "BERKEMBANG",
      idmScore: additionalProps?.idmScore ?? 0.5,
      population: additionalProps?.population ?? 0,
      area: additionalProps?.area ?? 0,
      ...additionalProps,
    },
    geometry: result.geojson as VillageFeature["geometry"],
  };
}

/**
 * Fetch multiple village boundaries
 * Note: Respect Nominatim rate limit (max 1 request per second)
 * 
 * @param villages - Array of { name, district } objects
 * @returns Array of VillageFeatures
 */
export async function fetchMultipleVillageBoundaries(
  villages: Array<{ 
    name: string; 
    district?: string;
    additionalProps?: Partial<VillageGeoJSONProperties>;
  }>
): Promise<VillageFeature[]> {
  const features: VillageFeature[] = [];

  for (const village of villages) {
    // Respect rate limit: 1 request per second
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const result = await fetchVillageBoundary(village.name, village.district);
    
    if (result) {
      const feature = nominatimToVillageFeature(result, village.additionalProps);
      if (feature) {
        features.push(feature);
      }
    }
  }

  return features;
}

/**
 * Search for a location and get its boundary
 * More flexible than fetchVillageBoundary
 */
export async function searchLocationBoundary(
  searchQuery: string
): Promise<NominatimResult[]> {
  try {
    const params = new URLSearchParams({
      q: searchQuery,
      format: "json",
      polygon_geojson: "1",
      addressdetails: "1",
      limit: "5",
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params}`,
      {
        headers: {
          "User-Agent": "SIMPOTDES/1.0 (Village Mapping Application)",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Nominatim API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Search failed for: ${searchQuery}`, error);
    return [];
  }
}

/**
 * Example usage:
 * 
 * // Fetch single village
 * const result = await fetchVillageBoundary("Bunut Baok", "Lombok Tengah");
 * if (result?.geojson) {
 *   console.log("Polygon coordinates:", result.geojson.coordinates);
 * }
 * 
 * // Convert to VillageFeature
 * const feature = nominatimToVillageFeature(result, {
 *   idmStatus: "BERKEMBANG",
 *   idmScore: 0.65,
 *   population: 5000,
 * });
 */
