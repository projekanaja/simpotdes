'use client';

/**
 * MapDataProvider - Client component that receives server data
 * and provides it to the map components through context or props
 */

import { createContext, useContext, ReactNode } from 'react';
import type { VillageFeature } from '@/types/domain';
import type { RegencyStats, IdmStatusCount } from '@/types/repositories';

interface MapDataContextType {
  villageFeatures: VillageFeature[];
  regencyStats: RegencyStats[];
  idmDistribution: IdmStatusCount[];
  isLoading: boolean;
}

const MapDataContext = createContext<MapDataContextType | null>(null);

export function useMapData() {
  const context = useContext(MapDataContext);
  if (!context) {
    throw new Error('useMapData must be used within MapDataProvider');
  }
  return context;
}

interface MapDataProviderProps {
  children: ReactNode;
  villageFeatures: VillageFeature[];
  regencyStats: RegencyStats[];
  idmDistribution: IdmStatusCount[];
}

export function MapDataProvider({ 
  children, 
  villageFeatures,
  regencyStats,
  idmDistribution 
}: MapDataProviderProps) {
  return (
    <MapDataContext.Provider 
      value={{ 
        villageFeatures, 
        regencyStats, 
        idmDistribution,
        isLoading: false 
      }}
    >
      {children}
    </MapDataContext.Provider>
  );
}
