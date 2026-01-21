"use client";

/**
 * HomePage Client Component
 * Renders the complete homepage UI with map
 * 
 * This is a Client Component that receives pre-fetched data from
 * the Server Component (page.tsx)
 */

import Link from "next/link";
import { MapPin, BarChart3, Users, Database } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import type { VillageFeature } from "@/types/domain";
import { MapView } from "./MapView";

interface HomePageProps {
  villageFeatures: VillageFeature[];
  totalVillages: number;
  totalPopulation: number;
  mandiriCount: number;
}

export function HomePage({
  villageFeatures,
  totalVillages,
  totalPopulation,
  mandiriCount,
}: HomePageProps) {
  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="border-b bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-linear-to-br from-blue-600 to-green-600">
              <MapPin className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">SIMPOTDES</h1>
              <p className="text-xs text-gray-500">
                Sistem Informasi Pemetaan Potensi Desa Lombok
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="hidden items-center gap-6 md:flex">
            <QuickStat
              icon={<Database className="h-4 w-4" />}
              label="Total Desa"
              value={totalVillages.toString()}
            />
            <QuickStat
              icon={<Users className="h-4 w-4" />}
              label="Populasi"
              value={formatNumber(totalPopulation)}
            />
            <QuickStat
              icon={<BarChart3 className="h-4 w-4" />}
              label="Mandiri"
              value={mandiriCount.toString()}
              color="text-green-600"
            />
          </div>

          {/* Login Button */}
          <Link 
            href="/login"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Login Admin
          </Link>
        </div>
      </header>

      {/* Map Container */}
      <main className="relative flex-1">
        <MapView villageFeatures={villageFeatures} />

        {/* Instructions overlay */}
        <div className="absolute bottom-4 left-4 z-1000 hidden rounded-lg bg-white/90 p-3 shadow-lg backdrop-blur-sm lg:block">
          <p className="text-xs text-gray-600">
            <span className="font-semibold">💡 Tips:</span> Klik wilayah desa
            untuk melihat detail informasi
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-gray-50 px-4 py-2 text-center text-xs text-gray-500">
        © 2026 SIMPOTDES - Universitas [Nama Kampus]. Data bersumber dari
        Kemendesa, BPS, dan BIG.
      </footer>
    </div>
  );
}

/**
 * Quick Stat component for header
 */
function QuickStat({
  icon,
  label,
  value,
  color = "text-gray-800",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-gray-400">{icon}</div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className={`text-sm font-semibold ${color}`}>{value}</p>
      </div>
    </div>
  );
}
