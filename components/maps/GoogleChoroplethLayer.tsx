"use client";

import { useEffect, useRef } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { getIDMColor } from "@/lib/constants";
import type { VillageFeatureCollection, VillageGeoJSONProperties, IDMStatus } from "@/types";

interface GoogleChoroplethLayerProps {
  data: VillageFeatureCollection;
  onFeatureClick?: (properties: VillageGeoJSONProperties) => void;
  onFeatureHover?: (properties: VillageGeoJSONProperties | null) => void;
  selectedId?: string;
  /** Show prominent boundary lines between villages */
  showBoundaryLines?: boolean;
}

export function GoogleChoroplethLayer({
  data,
  onFeatureClick,
  onFeatureHover,
  selectedId,
  showBoundaryLines = true,
}: GoogleChoroplethLayerProps) {
  const map = useMap();
  const listenersRef = useRef<google.maps.MapsEventListener[]>([]);

  // Update Data & Style
  useEffect(() => {
    if (!map || !data) return;

    // 1. Clear existing data to avoid duplicates
    // Note: detailed data management might need a more robust diffing strategy
    // but for "layer switching" this is okay.
    map.data.forEach((feature) => {
      map.data.remove(feature);
    });

    // 2. Add GeoJSON
    map.data.addGeoJson(data);

    // 3. Set Style Function with boundary lines
    map.data.setStyle((feature) => {
      const idmStatus = feature.getProperty("idmStatus") as IDMStatus;
      const id = feature.getProperty("id");
      const isSelected = selectedId === id;

      const color = getIDMColor(idmStatus);

      // Boundary line styling based on showBoundaryLines prop
      const strokeColor = showBoundaryLines ? "#374151" : "#ffffff"; // gray-700 or white
      const strokeWeight = isSelected ? 3 : (showBoundaryLines ? 1.5 : 0.5);
      const strokeOpacity = showBoundaryLines ? 0.8 : 0.5;

      return {
        fillColor: color,
        fillOpacity: isSelected ? 0.85 : 0.5,
        strokeColor: strokeColor,
        strokeWeight: strokeWeight,
        strokeOpacity: strokeOpacity,
        zIndex: isSelected ? 10 : 1,
        clickable: true,
      };
    });

  }, [map, data, selectedId]);

  // Event Listeners
  useEffect(() => {
    if (!map) return;

    // Clean up old listeners
    listenersRef.current.forEach((l) => google.maps.event.removeListener(l));
    listenersRef.current = [];

    // Click
    const clickListener = map.data.addListener("click", (event: google.maps.Data.MouseEvent) => {
      const properties = event.feature.toGeoJson((json: any) => { // Use 'any' temporarily as GeoJSON types can be complex in GMaps
          // This call is async in some versions, but usually sync for simple features.
          // Actually feature.getProperty is synchronous.
      }); 
      
      // Better way to get properties:
      const id = event.feature.getProperty("id");
      const name = event.feature.getProperty("name");
      const idmStatus = event.feature.getProperty("idmStatus");
      const idmScore = event.feature.getProperty("idmScore");
      // ... construct the object or retrieve from original data source if needed.
      // But since we have the properties locally:
      
      // Let's reconstruct the object
      const props: any = {};
      event.feature.forEachProperty((val, name) => {
          props[name] = val;
      });
      
      if (onFeatureClick) {
        onFeatureClick(props as VillageGeoJSONProperties);
      }
    });

    // MouseOver
    const mouseOverListener = map.data.addListener("mouseover", (event: google.maps.Data.MouseEvent) => {
      map.data.revertStyle();
      map.data.overrideStyle(event.feature, {
        strokeWeight: 2,
        strokeColor: "#333",
        zIndex: 5,
      });
      
      const props: any = {};
      event.feature.forEachProperty((val, name) => {
          props[name] = val;
      });
      
      if (onFeatureHover) {
        onFeatureHover(props as VillageGeoJSONProperties);
      }
    });

    // MouseOut
    const mouseOutListener = map.data.addListener("mouseout", (_event: google.maps.Data.MouseEvent) => {
      map.data.revertStyle();
      if (onFeatureHover) {
        onFeatureHover(null);
      }
    });

    listenersRef.current.push(clickListener, mouseOverListener, mouseOutListener);

    return () => {
       listenersRef.current.forEach((l) => google.maps.event.removeListener(l));
    };
  }, [map, onFeatureClick, onFeatureHover]);

  return null; // This component renders nothing to DOM, just manages map instance
}
