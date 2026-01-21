"use client";

/**
 * MapLegend - Displays color legend for the choropleth map
 */

import { IDM_COLOR_SCALE } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface MapLegendProps {
  className?: string;
  title?: string;
}

export function MapLegend({
  className,
  title = "Status Desa (IDM)",
}: MapLegendProps) {
  return (
    <div
      className={cn(
        "absolute bottom-4 right-4 z-1000 rounded-lg bg-white p-4 shadow-lg",
        className
      )}
    >
      <h4 className="mb-3 text-sm font-semibold text-gray-800">{title}</h4>
      <div className="space-y-2">
        {IDM_COLOR_SCALE.map((item) => (
          <div key={item.status} className="flex items-center gap-2">
            <div
              className="h-4 w-6 rounded border border-gray-300"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs text-gray-700">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MapLegend;
