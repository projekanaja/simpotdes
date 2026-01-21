/**
 * useMapControl - Custom hook for map controls (like Vue composable)
 * Provides convenient methods to control the map
 * 
 * @example
 * function MapToolbar() {
 *   const { flyToVillage, resetView, zoomIn, zoomOut } = useMapControl();
 *   
 *   return (
 *     <button onClick={() => flyToVillage("Bunut Baok")}>
 *       Go to Bunut Baok
 *     </button>
 *   );
 * }
 */

"use client";

import { useCallback } from "react";
import { useMapStore } from "@/stores/map-store";
import { LOMBOK_CENTER, MAP_ZOOM } from "@/lib/constants";

// ============================================
// TYPES
// ============================================

interface UseMapControlReturn {
  // Current state (readonly)
  center: { lat: number; lng: number };
  zoom: number;
  isLoading: boolean;
  
  // Navigation actions
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  flyToVillage: (villageName: string) => Promise<boolean>;
  resetView: () => void;
  
  // Zoom actions
  zoomIn: () => void;
  zoomOut: () => void;
  setZoom: (zoom: number) => void;
  
  // Bounds actions
  fitToBounds: (bounds: [[number, number], [number, number]]) => void;
  
  // Layer actions
  showBoundary: (geometry: object, name: string) => void;
  clearBoundary: () => void;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useMapControl(): UseMapControlReturn {
  const {
    center,
    zoom,
    isMapLoading,
    setCenter,
    setZoom,
    flyTo: storeFlyTo,
    resetView: storeResetView,
    setSearchedBoundary,
  } = useMapStore();

  /**
   * Fly to a specific location
   */
  const flyTo = useCallback(
    (lat: number, lng: number, targetZoom?: number) => {
      storeFlyTo({ lat, lng }, targetZoom ?? MAP_ZOOM.VILLAGE);
    },
    [storeFlyTo]
  );

  /**
   * Fly to a village by name (uses geocoding)
   */
  const flyToVillage = useCallback(
    async (villageName: string): Promise<boolean> => {
      try {
        const response = await fetch(
          `/api/geocode?address=${encodeURIComponent(villageName + ", Lombok")}`
        );
        
        if (!response.ok) {
          return false;
        }
        
        const data = await response.json();
        
        if (data.result?.location) {
          flyTo(data.result.location.lat, data.result.location.lng, MAP_ZOOM.VILLAGE);
          return true;
        }
        
        return false;
      } catch {
        return false;
      }
    },
    [flyTo]
  );

  /**
   * Reset view to Lombok center
   */
  const resetView = useCallback(() => {
    storeResetView();
  }, [storeResetView]);

  /**
   * Zoom in by 1 level
   */
  const zoomIn = useCallback(() => {
    setZoom(Math.min(zoom + 1, MAP_ZOOM.MAX));
  }, [zoom, setZoom]);

  /**
   * Zoom out by 1 level
   */
  const zoomOut = useCallback(() => {
    setZoom(Math.max(zoom - 1, MAP_ZOOM.MIN));
  }, [zoom, setZoom]);

  /**
   * Fit map to bounds
   */
  const fitToBounds = useCallback(
    (bounds: [[number, number], [number, number]]) => {
      // Calculate center from bounds
      const centerLat = (bounds[0][0] + bounds[1][0]) / 2;
      const centerLng = (bounds[0][1] + bounds[1][1]) / 2;
      
      // Calculate appropriate zoom based on bounds size
      const latDiff = Math.abs(bounds[1][0] - bounds[0][0]);
      const lngDiff = Math.abs(bounds[1][1] - bounds[0][1]);
      const maxDiff = Math.max(latDiff, lngDiff);
      
      // Simple zoom calculation
      let targetZoom: number = MAP_ZOOM.ISLAND;
      if (maxDiff < 0.01) targetZoom = MAP_ZOOM.VILLAGE;
      else if (maxDiff < 0.05) targetZoom = MAP_ZOOM.SUB_DISTRICT;
      else if (maxDiff < 0.2) targetZoom = MAP_ZOOM.DISTRICT;
      
      flyTo(centerLat, centerLng, targetZoom);
    },
    [flyTo]
  );

  /**
   * Show a boundary on the map
   */
  const showBoundary = useCallback(
    (geometry: object, name: string) => {
      setSearchedBoundary({
        geometry: geometry as { type: "Polygon" | "MultiPolygon"; coordinates: number[][][] | number[][][][] },
        center: [center.lat, center.lng],
        name,
      });
    },
    [center, setSearchedBoundary]
  );

  /**
   * Clear boundary from map
   */
  const clearBoundary = useCallback(() => {
    setSearchedBoundary(null);
  }, [setSearchedBoundary]);

  return {
    // State
    center,
    zoom,
    isLoading: isMapLoading,
    
    // Navigation
    flyTo,
    flyToVillage,
    resetView,
    
    // Zoom
    zoomIn,
    zoomOut,
    setZoom,
    
    // Bounds
    fitToBounds,
    
    // Layers
    showBoundary,
    clearBoundary,
  };
}

export default useMapControl;
