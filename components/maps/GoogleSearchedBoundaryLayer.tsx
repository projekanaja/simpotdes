"use client";

import { useEffect, useRef } from "react";
import { useMap } from "@vis.gl/react-google-maps";

interface GeoJSONGeometry {
  type: "Polygon" | "MultiPolygon";
  coordinates: number[][][] | number[][][][];
}

interface GoogleSearchedBoundaryLayerProps {
  geometry: GeoJSONGeometry | null;
}

/**
 * Convert GeoJSON coordinates to Google Maps LatLng array
 */
function coordsToLatLngs(coords: number[][]): google.maps.LatLngLiteral[] {
  return coords.map(([lng, lat]) => ({ lat, lng }));
}

/**
 * Convert GeoJSON geometry to Google Maps Data geometry
 */
function geoJSONToGoogleGeometry(
  geojson: GeoJSONGeometry
): google.maps.Data.Polygon | google.maps.Data.MultiPolygon | null {
  try {
    if (geojson.type === "Polygon") {
      // Polygon: array of linear rings (first is outer, rest are holes)
      const paths = (geojson.coordinates as number[][][]).map(coordsToLatLngs);
      return new google.maps.Data.Polygon(paths);
    } else if (geojson.type === "MultiPolygon") {
      // MultiPolygon: array of polygons
      const polygons = (geojson.coordinates as number[][][][]).map((polygon) => {
        const paths = polygon.map(coordsToLatLngs);
        return paths;
      });
      return new google.maps.Data.MultiPolygon(polygons);
    }
    return null;
  } catch (e) {
    console.error("[GoogleSearchedBoundaryLayer] Geometry conversion error:", e);
    return null;
  }
}

export function GoogleSearchedBoundaryLayer({ geometry }: GoogleSearchedBoundaryLayerProps) {
  const map = useMap();
  const featureRef = useRef<google.maps.Data.Feature | null>(null);

  useEffect(() => {
    if (!map || !geometry) {
      // Clean up if geometry is removed
      if (featureRef.current && map) {
        map.data.remove(featureRef.current);
        featureRef.current = null;
      }
      return;
    }

    // Clean up previous feature
    if (featureRef.current) {
      map.data.remove(featureRef.current);
    }

    try {
      // Convert GeoJSON to Google Maps geometry
      const googleGeometry = geoJSONToGoogleGeometry(geometry);
      
      if (!googleGeometry) {
        console.warn("[GoogleSearchedBoundaryLayer] Could not convert geometry");
        return;
      }

      // Create new feature with converted geometry
      const feature = new google.maps.Data.Feature({
        geometry: googleGeometry,
        properties: {
          isSearchedBoundary: true,
        },
      });

      // Add to map
      map.data.add(feature);
      featureRef.current = feature;

      // Apply specific style (high priority)
      map.data.overrideStyle(feature, {
        fillColor: "#fbbf24", // Amber-400
        fillOpacity: 0.15,
        strokeColor: "#f59e0b", // Amber-500
        strokeWeight: 3,
        zIndex: 100, // Top
        clickable: false,
      });

      console.log("[GoogleSearchedBoundaryLayer] Boundary added successfully");
    } catch (e) {
      console.error("[GoogleSearchedBoundaryLayer] Failed to add boundary:", e);
    }

    // Cleanup on unmount or change
    return () => {
      if (featureRef.current && map) {
        map.data.remove(featureRef.current);
        featureRef.current = null;
      }
    };
  }, [map, geometry]);

  return null;
}
