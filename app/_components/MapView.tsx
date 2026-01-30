"use client";

/**
 * MapView - Main interactive map component for homepage
 * Wraps LeafletMap with Choropleth layer and controls
 * 
 * Features:
 * - Village choropleth layer with IDM status colors
 * - Search villages and show their boundaries from OpenStreetMap
 * - Click on village to show detail panel
 */

import { useCallback, useMemo } from "react";
import type { VillageGeoJSONProperties } from "@/types";
import type { VillageFeature } from "@/types/domain";
import { VillageDetailPanel } from "@/components/shared";
import { MapLegend } from "@/components/maps/MapLegend";
import VillageSearch from "@/components/shared/VillageSearch";
import { useMapStore } from "@/stores/map-store";
import { APIProvider } from "@vis.gl/react-google-maps";
import { GoogleMapComp } from "@/components/maps/GoogleMapComp";
import { GoogleChoroplethLayer } from "@/components/maps/GoogleChoroplethLayer";
import { GoogleSearchedBoundaryLayer } from "@/components/maps/GoogleSearchedBoundaryLayer";
// GoogleBoundaryLayer disabled - requires premium Google Maps setup
// import { GoogleBoundaryLayer } from "@/components/maps/GoogleBoundaryLayer";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

// Type for searched boundary
interface SearchedBoundary {
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
  center: [number, number];
  name: string;
}

interface MapViewProps {
  /** Village features from database (optional, falls back to empty) */
  villageFeatures?: VillageFeature[];
}

export function MapView({ villageFeatures = [] }: MapViewProps) {
  // Use global store state
  const {
    selectedVillage,
    selectVillage,
    hoveredVillage,
    hoverVillage,
    isPanelOpen,
    searchedBoundary,
    setSearchedBoundary,
    flyTo
  } = useMapStore();

  // Convert VillageFeature[] to GeoJSON FeatureCollection for map
  const geoJsonData = useMemo(() => {
    if (!villageFeatures.length) return null;
    
    return {
      type: 'FeatureCollection' as const,
      features: villageFeatures.filter(f => f.geometry !== null),
    };
  }, [villageFeatures]);

  // Fetch custom fields when village is selected
  const handleFeatureClick = useCallback(
    async (properties: VillageGeoJSONProperties) => {
      // First, select village to show panel immediately
      selectVillage(properties);
      
      // Then fetch custom fields asynchronously
      try {
        const { getVillageCustomFields } = await import('@/actions/custom-fields-actions');
        const result = await getVillageCustomFields(properties.id);
        
        if (result.success && result.data) {
          // Update selected village with custom fields
          selectVillage({
            ...properties,
            customFields: result.data,
          });
        }
      } catch (error) {
        console.error('Error fetching custom fields:', error);
      }
    },
    [selectVillage]
  );

  const handleFeatureHover = useCallback(
    (properties: VillageGeoJSONProperties | null) => {
      hoverVillage(properties);
    },
    [hoverVillage]
  );

  // Handle search result selection
  const handleSearchSelect = useCallback(
    async (result: { 
        name: string; 
        lat: number; 
        lon: number; 
        geometry?: SearchedBoundary["geometry"];
        villageData?: VillageGeoJSONProperties;
    }) => {
      // Fly to location
      flyTo({ lat: result.lat, lng: result.lon }, 15);
      
      // If we have village data from database, select it directly
      if (result.villageData) {
        selectVillage(result.villageData);
        // Don't show separate searched boundary since village is selected
        setSearchedBoundary(null);
        
        // Fetch custom fields asynchronously
        try {
          const { getVillageCustomFields } = await import('@/actions/custom-fields-actions');
          const customFieldsResult = await getVillageCustomFields(result.villageData.id);
          
          if (customFieldsResult.success && customFieldsResult.data) {
            selectVillage({
              ...result.villageData,
              customFields: customFieldsResult.data,
            });
          }
        } catch (error) {
          console.error('Error fetching custom fields:', error);
        }
      } else if (result.geometry) {
        // Fallback: show boundary without village data
        setSearchedBoundary({
          geometry: result.geometry,
          center: [result.lat, result.lon],
          name: result.name,
        });
      }
    },
    [selectVillage, setSearchedBoundary, flyTo]
  );

  // Clear searched boundary
  const clearSearchedBoundary = useCallback(() => {
    setSearchedBoundary(null);
  }, [setSearchedBoundary]);

  return (
    <APIProvider apiKey={API_KEY} libraries={['geometry']}>
      <div className="relative h-full w-full">
        {/* Search Bar - Top Center */}
        <div className="absolute left-1/2 top-4 z-1000 -translate-x-1/2">
          <VillageSearch
            onSelectResult={handleSearchSelect}
            className="w-96 shadow-xl"
          />
        </div>

        {/* Map Container */}
        <div className="h-full w-full">
            <GoogleMapComp>
                {/* 
                  Google Feature Layers disabled - requires premium Map ID setup
                  Village boundaries come from:
                  1. Database (GoogleChoroplethLayer) - for stored village data
                  2. OSM Nominatim (GoogleSearchedBoundaryLayer) - for search results
                */}
                
                {/* Choropleth Layer - use DB data for Desa boundaries */}
                {geoJsonData && (
                  <GoogleChoroplethLayer
                      data={geoJsonData}
                      onFeatureClick={handleFeatureClick}
                      onFeatureHover={handleFeatureHover}
                      selectedId={selectedVillage?.id}
                      showBoundaryLines={true}
                  />
                )}
                
                {/* Show message if no data */}
                {!geoJsonData && (
                  <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white/90 p-4 shadow-lg">
                    <p className="text-sm text-gray-600">
                      Tidak ada data geometri desa. Jalankan <code className="bg-gray-100 px-1 rounded">prisma db seed</code> terlebih dahulu.
                    </p>
                  </div>
                )}
                
                {/* Searched Boundary Layer */}
                {searchedBoundary?.geometry && (
                    <GoogleSearchedBoundaryLayer 
                        geometry={searchedBoundary.geometry} 
                    />
                )}
            </GoogleMapComp>
        </div>

        {/* Map Legend */}
        <MapLegend />

        {/* Searched Boundary Info */}
        {searchedBoundary && (
          <div className="absolute left-4 top-20 z-1000 rounded-lg bg-white p-3 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-emerald-700">📍 {searchedBoundary.name}</p>
                <p className="text-xs text-gray-500">
                  {/* Google Geocode usually doesn't give boundary unless polygon is fetched separately */}
                  Lokasi terpilih
                </p>
              </div>
              <button
                onClick={clearSearchedBoundary}
                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Clear boundary"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Hover Info Box */}
        {hoveredVillage && !isPanelOpen && !searchedBoundary && (
          <div className="absolute left-4 top-4 z-1000  rounded-lg bg-white p-3 shadow-lg">
            <p className="font-semibold text-gray-800">{hoveredVillage.name}</p>
            <p className="text-xs text-gray-500">
              {hoveredVillage.subDistrictName}, {hoveredVillage.districtName}
            </p>
          </div>
        )}

        {/* Village Detail Panel */}
        <VillageDetailPanel />
      </div>
    </APIProvider>
  );
}

// Functions removed to be replaced by Google Maps implementation


export default MapView;
