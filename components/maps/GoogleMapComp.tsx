"use client";

import { useMemo, useEffect } from "react";
import {
  Map,
  useMap,
  useMapsLibrary,
  ControlPosition,
  MapControl,
} from "@vis.gl/react-google-maps";
import { useMapStore } from "@/stores/map-store";
import { LOMBOK_CENTER, MAP_ZOOM } from "@/lib/constants";

// Map ID for Vector map (required for Feature Layers/Boundaries)
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

interface GoogleMapCompProps {
  children?: React.ReactNode;
}

export function GoogleMapComp({ children }: GoogleMapCompProps) {
  const map = useMap();
  const maps = useMapsLibrary("maps");
  const {
    center,
    zoom,
    setCenter,
    setZoom,
    isPanelOpen,
    searchQuery,
    selectedVillage,
  } = useMapStore();

  // Initialize Map Options
  // We don't control "center" and "zoom" fully via props to allow free movement,
  // but we observe them to update our store.
  // OR we control them fully. Controlled components in Maps can be jittery.
  // Best practice: Uncontrolled map, sync events to store.

  useEffect(() => {
    if (!map) return;

    const listener = map.addListener("center_changed", () => {
      const c = map.getCenter();
      if (c) {
        // Debounce or just set logic? 
        // We might not want to update store on every pixel drag for performance,
        // but for now let's keep it simple.
        // setCenter({ lat: c.lat(), lng: c.lng() });
      }
    });

    const zoomListener = map.addListener("zoom_changed", () => {
      const z = map.getZoom();
      if (z) {
         setZoom(z); // Sync zoom to store
      }
    });

    return () => {
      google.maps.event.removeListener(listener);
      google.maps.event.removeListener(zoomListener);
    };
  }, [map, setCenter, setZoom]);
  
  // React to Store Changes (Programmatic Navigation)
  // When store.center changes (e.g. from search), we move the map.
  useEffect(() => {
    if (!map) return;
    
    // Check if map is already close to target to avoid loops
    const current = map.getCenter();
    if (
      current && 
      Math.abs(current.lat() - center.lat) < 0.0001 && 
      Math.abs(current.lng() - center.lng) < 0.0001
    ) {
      return;
    }
    
    map.panTo(center);
  }, [map, center]);

  useEffect(() => {
    if (!map) return;
    if (map.getZoom() !== zoom) {
      map.setZoom(zoom);
    }
  }, [map, zoom]);

  // Restriction to Lombok Area
  useEffect(() => {
    if (!map) return;
    
    // Handle bounds restriction if needed
    // const lombokBounds = new google.maps.LatLngBounds(
    //   { lat: -9.1, lng: 115.8 }, // SW
    //   { lat: -8.1, lng: 116.9 }  // NE
    // );
    
    // map.setOptions({
    //   restriction: {
    //     latLngBounds: lombokBounds,
    //     strictBounds: false,
    //   },
    // });
  }, [map]);

  return (
    <>
      <Map
        defaultCenter={LOMBOK_CENTER}
        defaultZoom={MAP_ZOOM.ISLAND}
        gestureHandling={"greedy"}
        disableDefaultUI={false}
        mapId={MAP_ID} // Vector Map ID for Feature Layers support
        className="h-full w-full"
        fullscreenControl={false}
        mapTypeControl={false}
        streetViewControl={false}
        zoomControl={true}
        zoomControlOptions={{ position: ControlPosition.RIGHT_BOTTOM }}
        // Events
        onDragend={(e) => {
           const c = e.map.getCenter();
           if(c) setCenter({ lat: c.lat(), lng: c.lng() });
        }}
      >
         {children}
      </Map>
    </>
  );
}
