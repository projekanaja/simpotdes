/**
 * useGeocode - Custom hook for geocoding (like Vue composable)
 * Handles Google Maps geocoding with caching and error handling
 * 
 * @example
 * // Similar to Vue composable usage:
 * // const { search, results, isLoading, error } = useGeocode()
 * 
 * function SearchComponent() {
 *   const { search, results, isLoading, error } = useGeocode();
 *   
 *   const handleSearch = async () => {
 *     await search("Bunut Baok");
 *   };
 * }
 */

"use client";

import { useState, useCallback, useRef } from "react";
import { useMapStore } from "@/stores/map-store";

// ============================================
// TYPES
// ============================================

interface GeocodingResult {
  placeId: string;
  formattedAddress: string;
  location: {
    lat: number;
    lng: number;
  };
  viewport?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
  addressComponents?: {
    village?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
  };
}

interface AutocompletePrediction {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

interface UseGeocodeReturn {
  // State (like Vue refs)
  results: AutocompletePrediction[];
  selectedResult: GeocodingResult | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions (like Vue methods)
  search: (query: string) => Promise<void>;
  selectPlace: (placeId: string) => Promise<GeocodingResult | null>;
  geocode: (address: string) => Promise<GeocodingResult | null>;
  reverseGeocode: (lat: number, lng: number) => Promise<GeocodingResult | null>;
  clearResults: () => void;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useGeocode(): UseGeocodeReturn {
  // Local state (like Vue refs)
  const [results, setResults] = useState<AutocompletePrediction[]>([]);
  const [selectedResult, setSelectedResult] = useState<GeocodingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Global state from store
  const { setSearchedBoundary, setIsSearching } = useMapStore();
  
  // Cache for results (like Vue computed with cache)
  const cacheRef = useRef<Map<string, GeocodingResult>>(new Map());
  
  // Debounce timer
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Search for places with autocomplete
   */
  const search = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    // Debounce search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      setIsSearching(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/geocode/autocomplete?input=${encodeURIComponent(query)}`
        );
        
        if (!response.ok) {
          throw new Error("Search failed");
        }
        
        const data = await response.json();
        setResults(data.predictions || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed");
        setResults([]);
      } finally {
        setIsLoading(false);
        setIsSearching(false);
      }
    }, 300); // 300ms debounce
  }, [setIsSearching]);

  /**
   * Get place details by place ID
   */
  const selectPlace = useCallback(async (placeId: string): Promise<GeocodingResult | null> => {
    // Check cache first
    if (cacheRef.current.has(placeId)) {
      const cached = cacheRef.current.get(placeId)!;
      setSelectedResult(cached);
      return cached;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/geocode/place?placeId=${placeId}`);
      
      if (!response.ok) {
        throw new Error("Failed to get place details");
      }
      
      const data = await response.json();
      
      if (data.result) {
        // Cache the result
        cacheRef.current.set(placeId, data.result);
        setSelectedResult(data.result);
        return data.result;
      }
      
      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get place details");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Geocode an address directly
   */
  const geocode = useCallback(async (address: string): Promise<GeocodingResult | null> => {
    // Check cache
    const cacheKey = `addr:${address.toLowerCase()}`;
    if (cacheRef.current.has(cacheKey)) {
      return cacheRef.current.get(cacheKey)!;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/geocode?address=${encodeURIComponent(address)}`
      );
      
      if (!response.ok) {
        throw new Error("Geocoding failed");
      }
      
      const data = await response.json();
      
      if (data.result) {
        cacheRef.current.set(cacheKey, data.result);
        setSelectedResult(data.result);
        return data.result;
      }
      
      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Geocoding failed");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Reverse geocode coordinates to address
   */
  const reverseGeocode = useCallback(async (
    lat: number,
    lng: number
  ): Promise<GeocodingResult | null> => {
    const cacheKey = `latlng:${lat.toFixed(6)},${lng.toFixed(6)}`;
    
    if (cacheRef.current.has(cacheKey)) {
      return cacheRef.current.get(cacheKey)!;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
      
      if (!response.ok) {
        throw new Error("Reverse geocoding failed");
      }
      
      const data = await response.json();
      
      if (data.result) {
        cacheRef.current.set(cacheKey, data.result);
        return data.result;
      }
      
      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reverse geocoding failed");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Clear all results
   */
  const clearResults = useCallback(() => {
    setResults([]);
    setSelectedResult(null);
    setError(null);
  }, []);

  return {
    // State
    results,
    selectedResult,
    isLoading,
    error,
    
    // Actions
    search,
    selectPlace,
    geocode,
    reverseGeocode,
    clearResults,
  };
}

export default useGeocode;
