/**
 * Village Search Component
 * Search for villages directly from database
 * Uses server action for search + returns geometry from BIG data
 */

"use client";

import { useState, useCallback, useTransition, useEffect, useRef } from "react";
import { Search, MapPin, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { searchVillages } from "@/actions/village-actions";
import type { VillageFeature } from "@/types/domain";
import { getIDMColor, getIDMLabel } from "@/lib/constants";

// Interface adaptation for the consuming component
interface SearchResultAdapter {
  name: string;
  lat: number;
  lon: number;
  geometry?: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
  villageData?: VillageFeature["properties"];
}

interface VillageSearchProps {
  onSelectResult?: (result: SearchResultAdapter) => void;
  onBoundaryFound?: (geometry: SearchResultAdapter["geometry"], center: [number, number]) => void;
  className?: string;
}

export default function VillageSearch({
  onSelectResult,
  onBoundaryFound,
  className,
}: VillageSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<VillageFeature[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipSearchRef = useRef(false);

  // Debounced search as user types
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Skip search if a result was just selected
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    if (query.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        setError(null);
        const response = await searchVillages(query, 10);
        
        if (response.success && response.data) {
          setResults(response.data);
          setIsOpen(true);
        } else {
          setError(response.error || "Gagal mencari desa");
        }
      });
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  const handleSelectResult = useCallback((village: VillageFeature) => {
    // Skip next search when query changes
    skipSearchRef.current = true;
    setIsOpen(false);
    setResults([]);
    setQuery(village.properties.name);

    const geometry = village.geometry as SearchResultAdapter["geometry"] | null;
    const centerLat = (village.properties as { centerLat?: number }).centerLat;
    const centerLng = (village.properties as { centerLng?: number }).centerLng;

    // Adapt to the expected format
    if (onSelectResult) {
      onSelectResult({
        name: `${village.properties.name}, ${village.properties.subDistrictName}, ${village.properties.districtName}`,
        lat: centerLat ?? 0,
        lon: centerLng ?? 0,
        geometry: geometry ?? undefined,
        villageData: village.properties,
      });
    }

    // Also call legacy callback if provided
    if (onBoundaryFound && geometry && centerLat && centerLng) {
      onBoundaryFound(geometry, [centerLat, centerLng]);
    }
  }, [onSelectResult, onBoundaryFound]);

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setError(null);
  };

  return (
    <div className={cn("relative w-full max-w-md", className)}>
      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari desa... (contoh: Bunut Baok)"
          className="w-full pl-10 pr-12 py-2.5 bg-white border text-black border-gray-300 rounded-lg shadow-sm placeholder:text-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
        />
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {isPending && (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          )}
          {query && !isPending && (
            <button
              onClick={clearSearch}
              className="p-1 hover:bg-gray-100 rounded"
              aria-label="Clear search"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="absolute top-full left-0 right-0 mt-1 p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm z-50">
          {error}
        </div>
      )}

      {/* Search Results Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-80 overflow-y-auto z-50">
          <div className="p-2 border-b border-gray-100 bg-gray-50">
            <span className="text-xs text-gray-500">
              {results.length} desa ditemukan
            </span>
          </div>
          
          {results.map((village) => (
            <button
              key={village.properties.id}
              onClick={() => handleSelectResult(village)}
              className="w-full p-3 text-left hover:bg-emerald-50 border-b border-gray-100 last:border-b-0 transition-colors"
            >
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 truncate">
                      {village.properties.name}
                    </p>
                    <span 
                      className="text-[10px] px-1.5 py-0.5 rounded text-white shrink-0"
                      style={{ backgroundColor: getIDMColor(village.properties.idmStatus) }}
                    >
                      {getIDMLabel(village.properties.idmStatus)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">
                    Kec. {village.properties.subDistrictName}, {village.properties.districtName}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No Results */}
      {isOpen && results.length === 0 && !isPending && !error && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-1 p-4 bg-white border border-gray-200 rounded-lg shadow-lg text-center z-50">
          <p className="text-gray-500 text-sm">
            Tidak ditemukan desa "{query}"
          </p>
          <p className="text-gray-400 text-xs mt-1">
            Pastikan nama desa sudah benar
          </p>
        </div>
      )}
    </div>
  );
}
