/**
 * Map Store - Global state management for map
 * Using Zustand (similar to Pinia in Vue)
 * 
 * @example
 * // In component (like Vue composable)
 * const { center, zoom, setCenter, flyTo } = useMapStore();
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { VillageGeoJSONProperties } from "@/types";

// ============================================
// TYPES
// ============================================

interface MapPosition {
  lat: number;
  lng: number;
}

interface SearchedBoundary {
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
  center: [number, number];
  name: string;
}

interface MapState {
  // Map view state
  center: MapPosition;
  zoom: number;
  
  // Selected village
  selectedVillage: VillageGeoJSONProperties | null;
  hoveredVillage: VillageGeoJSONProperties | null;
  
  // Search state
  searchQuery: string;
  searchedBoundary: SearchedBoundary | null;
  isSearching: boolean;
  
  // Panel state
  isPanelOpen: boolean;
  
  // Loading states
  isMapLoading: boolean;
}

interface MapActions {
  // Map view actions
  setCenter: (center: MapPosition) => void;
  setZoom: (zoom: number) => void;
  flyTo: (position: MapPosition, zoom?: number) => void;
  resetView: () => void;
  
  // Selection actions
  selectVillage: (village: VillageGeoJSONProperties | null) => void;
  hoverVillage: (village: VillageGeoJSONProperties | null) => void;
  
  // Search actions
  setSearchQuery: (query: string) => void;
  setSearchedBoundary: (boundary: SearchedBoundary | null) => void;
  setIsSearching: (isSearching: boolean) => void;
  clearSearch: () => void;
  
  // Panel actions
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;
  
  // Loading actions
  setMapLoading: (loading: boolean) => void;
}

type MapStore = MapState & MapActions;

// ============================================
// DEFAULT VALUES (Lombok center)
// ============================================

const DEFAULT_CENTER: MapPosition = {
  lat: -8.5833,
  lng: 116.1167,
};

const DEFAULT_ZOOM = 10;

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useMapStore = create<MapStore>()(
  devtools(
    persist(
      (set, get) => ({
        // ==================
        // Initial State
        // ==================
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        selectedVillage: null,
        hoveredVillage: null,
        searchQuery: "",
        searchedBoundary: null,
        isSearching: false,
        isPanelOpen: false,
        isMapLoading: true,

        // ==================
        // Map View Actions
        // ==================
        setCenter: (center) => set({ center }, false, "setCenter"),
        
        setZoom: (zoom) => set({ zoom }, false, "setZoom"),
        
        flyTo: (position, zoom) =>
          set(
            {
              center: position,
              zoom: zoom ?? get().zoom,
            },
            false,
            "flyTo"
          ),
        
        resetView: () =>
          set(
            {
              center: DEFAULT_CENTER,
              zoom: DEFAULT_ZOOM,
              searchedBoundary: null,
              selectedVillage: null,
              isPanelOpen: false,
            },
            false,
            "resetView"
          ),

        // ==================
        // Selection Actions
        // ==================
        selectVillage: (village) =>
          set(
            {
              selectedVillage: village,
              isPanelOpen: village !== null,
            },
            false,
            "selectVillage"
          ),
        
        hoverVillage: (village) =>
          set({ hoveredVillage: village }, false, "hoverVillage"),

        // ==================
        // Search Actions
        // ==================
        setSearchQuery: (query) =>
          set({ searchQuery: query }, false, "setSearchQuery"),
        
        setSearchedBoundary: (boundary) =>
          set({ searchedBoundary: boundary }, false, "setSearchedBoundary"),
        
        setIsSearching: (isSearching) =>
          set({ isSearching }, false, "setIsSearching"),
        
        clearSearch: () =>
          set(
            {
              searchQuery: "",
              searchedBoundary: null,
              isSearching: false,
            },
            false,
            "clearSearch"
          ),

        // ==================
        // Panel Actions
        // ==================
        openPanel: () => set({ isPanelOpen: true }, false, "openPanel"),
        
        closePanel: () =>
          set(
            {
              isPanelOpen: false,
              selectedVillage: null,
            },
            false,
            "closePanel"
          ),
        
        togglePanel: () =>
          set(
            (state) => ({ isPanelOpen: !state.isPanelOpen }),
            false,
            "togglePanel"
          ),

        // ==================
        // Loading Actions
        // ==================
        setMapLoading: (loading) =>
          set({ isMapLoading: loading }, false, "setMapLoading"),
      }),
      {
        name: "simpotdes-map-store",
        // Only persist certain fields
        partialize: (state) => ({
          center: state.center,
          zoom: state.zoom,
        }),
      }
    ),
    { name: "MapStore" }
  )
);

// ============================================
// SELECTOR HOOKS (like Vue computed)
// ============================================

/**
 * Get only selected village (optimized re-render)
 */
export const useSelectedVillage = () =>
  useMapStore((state) => state.selectedVillage);

/**
 * Get only hovered village
 */
export const useHoveredVillage = () =>
  useMapStore((state) => state.hoveredVillage);

/**
 * Get map position (center + zoom)
 */
export const useMapPosition = () =>
  useMapStore((state) => ({
    center: state.center,
    zoom: state.zoom,
  }));

/**
 * Get search state
 */
export const useSearchState = () =>
  useMapStore((state) => ({
    query: state.searchQuery,
    boundary: state.searchedBoundary,
    isSearching: state.isSearching,
  }));

/**
 * Check if any village is selected
 */
export const useHasSelection = () =>
  useMapStore((state) => state.selectedVillage !== null);
