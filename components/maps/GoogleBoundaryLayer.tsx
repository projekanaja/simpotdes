"use client";

/**
 * GoogleBoundaryLayer - Display administrative boundaries from Google Maps
 * Uses Google Maps Feature Layers (Data-driven styling)
 * 
 * IMPORTANT: Google Feature Layers only supports these levels:
 * - COUNTRY
 * - ADMINISTRATIVE_AREA_LEVEL_1 (Provinsi)
 * - ADMINISTRATIVE_AREA_LEVEL_2 (Kabupaten/Kota)
 * - LOCALITY
 * - POSTAL_CODE
 * 
 * For Desa/Kelurahan boundaries, use:
 * - Import GeoJSON from BIG (Badan Informasi Geospasial)
 * - Or use OpenStreetMap Nominatim API
 * 
 * @see https://developers.google.com/maps/documentation/javascript/dds-boundaries
 */

import { useEffect, useRef, useState } from "react";
import { useMap } from "@vis.gl/react-google-maps";

// Valid Feature Layer types supported by Google Maps
// Note: ADMINISTRATIVE_AREA_LEVEL_3 (Kecamatan) and LEVEL_4 (Desa) are NOT supported
type FeatureLayerType = 
  | "COUNTRY"
  | "ADMINISTRATIVE_AREA_LEVEL_1"  // Provinsi
  | "ADMINISTRATIVE_AREA_LEVEL_2"  // Kabupaten/Kota
  | "LOCALITY"
  | "POSTAL_CODE";

interface GoogleBoundaryLayerProps {
  /** Which administrative level to show (only LEVEL_1, LEVEL_2, LOCALITY, POSTAL_CODE, COUNTRY supported) */
  level?: FeatureLayerType;
  /** Fill color for boundaries */
  fillColor?: string;
  /** Fill opacity (0-1) */
  fillOpacity?: number;
  /** Stroke color for boundaries */
  strokeColor?: string;
  /** Stroke weight in pixels */
  strokeWeight?: number;
  /** Callback when a boundary is clicked */
  onBoundaryClick?: (placeId: string, name: string) => void;
}

export function GoogleBoundaryLayer({
  level = "ADMINISTRATIVE_AREA_LEVEL_2", // Default to Kabupaten/Kota (supported)
  fillColor = "#22c55e",
  fillOpacity = 0.3,
  strokeColor = "#15803d",
  strokeWeight = 1.5,
  onBoundaryClick,
}: GoogleBoundaryLayerProps) {
  const map = useMap();
  const featureLayerRef = useRef<google.maps.FeatureLayer | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!map) return;

    // Check if Feature Layers are supported
    // Feature layers require a Map ID with vector map enabled
    const initializeFeatureLayer = async () => {
      try {
        // Get the feature layer for the specified administrative level
        const featureLayer = map.getFeatureLayer(
          level as google.maps.FeatureType
        );

        if (!featureLayer) {
          setIsSupported(false);
          setError("Feature layers not supported. Ensure Map ID is configured with Vector map.");
          return;
        }

        featureLayerRef.current = featureLayer;

        // Apply data-driven styling
        featureLayer.style = {
          fillColor: fillColor,
          fillOpacity: fillOpacity,
          strokeColor: strokeColor,
          strokeWeight: strokeWeight,
        };

        // Add click listener if callback provided
        if (onBoundaryClick) {
          featureLayer.addListener("click", (event: google.maps.FeatureMouseEvent) => {
            const feature = event.features?.[0];
            if (feature) {
              // Feature properties are accessed differently in Feature Layers
              const placeId = (feature as any).placeId || "";
              const displayName = (feature as any).displayName || "Unknown";
              onBoundaryClick(placeId, displayName);
            }
          });
        }

        console.log(`[GoogleBoundaryLayer] Feature layer "${level}" initialized`);
      } catch (err) {
        console.error("[GoogleBoundaryLayer] Error:", err);
        setIsSupported(false);
        setError(err instanceof Error ? err.message : "Failed to initialize feature layer");
      }
    };

    initializeFeatureLayer();

    return () => {
      // Cleanup: reset style
      if (featureLayerRef.current) {
        featureLayerRef.current.style = null;
      }
    };
  }, [map, level, fillColor, fillOpacity, strokeColor, strokeWeight, onBoundaryClick]);

  // Update style when props change
  useEffect(() => {
    if (featureLayerRef.current) {
      featureLayerRef.current.style = {
        fillColor,
        fillOpacity,
        strokeColor,
        strokeWeight,
      };
    }
  }, [fillColor, fillOpacity, strokeColor, strokeWeight]);

  // Show warning if not supported
  if (!isSupported && error) {
    return (
      <div className="absolute bottom-4 left-4 z-10 max-w-sm rounded-lg bg-yellow-50 p-3 text-sm shadow-lg">
        <p className="font-medium text-yellow-800">⚠️ Boundary Layer</p>
        <p className="text-yellow-700">{error}</p>
        <p className="mt-1 text-xs text-yellow-600">
          Setup: Enable Map Tiles API dan buat Map ID dengan Vector map di Google Cloud Console.
        </p>
      </div>
    );
  }

  return null;
}

export default GoogleBoundaryLayer;
