/**
 * Google Maps Geocoding Service
 * Server-side service for geocoding addresses using Google Maps API
 * 
 * SECURITY NOTE:
 * For production, use a SEPARATE API key for server-side operations:
 * - Server key: IP address restrictions (backend server IP)
 * - Client key: HTTP referrer restrictions (your domain)
 * 
 * For development, we reuse NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
 * 
 * @see https://developers.google.com/maps/documentation/geocoding
 * @see https://developers.google.com/maps/api-security-best-practices
 */

import { 
  Client, 
  GeocodeResult, 
  LatLngLiteral,
  Language,
  PlaceAutocompleteType,
} from "@googlemaps/google-maps-services-js";
import { env } from "@/lib/env";

// Initialize Google Maps client
const googleMapsClient = new Client({});

// Indonesian language constant (type assertion needed for Google API)
const LANG_ID = "id" as unknown as Language;
const AUTOCOMPLETE_TYPE = "geocode" as unknown as PlaceAutocompleteType;

/**
 * Geocoding result type for SIMPOTDES
 */
export interface GeocodingResult {
  placeId: string;
  formattedAddress: string;
  location: {
    lat: number;
    lng: number;
  };
  viewport: {
    northeast: LatLngLiteral;
    southwest: LatLngLiteral;
  };
  addressComponents: {
    village?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
  };
  types: string[];
}

/**
 * Autocomplete prediction type
 */
export interface AutocompletePrediction {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  types: string[];
}

/**
 * Geocode an address to coordinates
 * 
 * @param address - Address string to geocode (e.g., "Bunut Baok, Lombok Tengah")
 * @returns Geocoding result with coordinates and address details
 */
export async function geocodeAddress(address: string): Promise<GeocodingResult | null> {
  try {
    const response = await googleMapsClient.geocode({
      params: {
        address: `${address}, Lombok, Nusa Tenggara Barat, Indonesia`,
        key: env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
        language: LANG_ID,
        region: "id", // Indonesia region bias
      },
    });

    if (response.data.status !== "OK" || response.data.results.length === 0) {
      console.warn(`Geocoding failed for "${address}": ${response.data.status}`);
      return null;
    }

    const result = response.data.results[0];
    return parseGeocodeResult(result);
  } catch (error) {
    console.error(`Geocoding error for "${address}":`, error);
    return null;
  }
}

/**
 * Reverse geocode coordinates to address
 * 
 * @param lat - Latitude
 * @param lng - Longitude
 * @returns Geocoding result with address details
 */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodingResult | null> {
  try {
    const response = await googleMapsClient.reverseGeocode({
      params: {
        latlng: { lat, lng },
        key: env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
        language: LANG_ID,
      },
    });

    if (response.data.status !== "OK" || response.data.results.length === 0) {
      return null;
    }

    const result = response.data.results[0];
    return parseGeocodeResult(result);
  } catch (error) {
    console.error(`Reverse geocoding error for [${lat}, ${lng}]:`, error);
    return null;
  }
}

/**
 * Search for places with autocomplete
 * Uses Place Autocomplete API for better suggestions
 * 
 * @param input - Search input text
 * @returns Array of autocomplete predictions
 */
export async function searchPlaces(input: string): Promise<AutocompletePrediction[]> {
  try {
    const response = await googleMapsClient.placeAutocomplete({
      params: {
        input: `${input}, Lombok`,
        key: env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
        language: LANG_ID,
        components: ["country:id"], // Restrict to Indonesia
        types: AUTOCOMPLETE_TYPE,
      },
    });

    if (response.data.status !== "OK") {
      return [];
    }

    return response.data.predictions.map((prediction) => ({
      placeId: prediction.place_id,
      description: prediction.description,
      mainText: prediction.structured_formatting.main_text,
      secondaryText: prediction.structured_formatting.secondary_text || "",
      types: prediction.types || [],
    }));
  } catch (error) {
    console.error(`Place autocomplete error for "${input}":`, error);
    return [];
  }
}

/**
 * Get place details by place ID
 * 
 * @param placeId - Google Place ID
 * @returns Geocoding result with full details
 */
export async function getPlaceDetails(placeId: string): Promise<GeocodingResult | null> {
  try {
    const response = await googleMapsClient.placeDetails({
      params: {
        place_id: placeId,
        key: env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
        language: LANG_ID,
        fields: ["place_id", "formatted_address", "geometry", "address_components", "types"],
      },
    });

    if (response.data.status !== "OK" || !response.data.result) {
      return null;
    }

    const result = response.data.result;
    
    return {
      placeId: result.place_id || placeId,
      formattedAddress: result.formatted_address || "",
      location: {
        lat: result.geometry?.location.lat || 0,
        lng: result.geometry?.location.lng || 0,
      },
      viewport: {
        northeast: result.geometry?.viewport?.northeast || { lat: 0, lng: 0 },
        southwest: result.geometry?.viewport?.southwest || { lat: 0, lng: 0 },
      },
      addressComponents: extractAddressComponents(result.address_components || []),
      types: result.types || [],
    };
  } catch (error) {
    console.error(`Place details error for "${placeId}":`, error);
    return null;
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Parse Google Geocode result to our format
 */
function parseGeocodeResult(result: GeocodeResult): GeocodingResult {
  return {
    placeId: result.place_id,
    formattedAddress: result.formatted_address,
    location: {
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng,
    },
    viewport: {
      northeast: result.geometry.viewport.northeast,
      southwest: result.geometry.viewport.southwest,
    },
    addressComponents: extractAddressComponents(result.address_components),
    types: result.types,
  };
}

/**
 * Extract Indonesian address components
 */
function extractAddressComponents(
  components: Array<{ long_name: string; short_name: string; types: string[] }>
): GeocodingResult["addressComponents"] {
  const result: GeocodingResult["addressComponents"] = {};

  for (const component of components) {
    // Village / Desa / Kelurahan
    if (
      component.types.includes("administrative_area_level_4") ||
      component.types.includes("sublocality_level_1")
    ) {
      result.village = component.long_name;
    }
    
    // Sub-district / Kecamatan
    if (component.types.includes("administrative_area_level_3")) {
      result.subDistrict = component.long_name;
    }
    
    // District / Kabupaten/Kota
    if (component.types.includes("administrative_area_level_2")) {
      result.district = component.long_name;
    }
    
    // Province / Provinsi
    if (component.types.includes("administrative_area_level_1")) {
      result.province = component.long_name;
    }
  }

  return result;
}
