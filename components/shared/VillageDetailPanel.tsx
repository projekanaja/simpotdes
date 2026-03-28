"use client";

/**
 * VillageDetailPanel - Side panel showing detailed village information
 * Opens when a village is clicked on the map
 */

import { X, MapPin, Users, Ruler, Building, TrendingUp, Home, Hash, AlertCircle } from "lucide-react";
import Image from "next/image";
import type { VillageCustomFieldData, VillageGeoJSONProperties } from "@/types";
import { getIDMColor, getIDMLabel } from "@/lib/constants";
import { formatNumber, formatArea, cn } from "@/lib/utils";
import { useMapStore } from "@/stores/map-store";

export function VillageDetailPanel() {
  const { selectedVillage: village, isPanelOpen: isOpen, closePanel: onClose } = useMapStore();

  if (!village) return null;

  const idmColor = getIDMColor(village.idmStatus);
  const idmLabel = getIDMLabel(village.idmStatus);
  
  const isKelurahan = village.tipeAdministrasi === "KELURAHAN";
  const hasPopulationData = village.population > 0;
  // Kelurahan di kota tidak memiliki data IDM dari Kemendes — bukan error
  const hasIdmData = isKelurahan || (village.idmScore != null && village.idmScore > 0);
  
  // Calculate density only if both population and area are available
  const density = hasPopulationData && village.area > 0 
    ? Math.round(village.population / village.area) 
    : null;

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-1001 bg-black/20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div
        className={cn(
          "fixed right-0 top-0 z-1000 h-full w-full max-w-md transform bg-white shadow-2xl transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between p-4"
          style={{ backgroundColor: idmColor }}
        >
          <div className="text-white">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold">{village.name}</h2>
              {/* Tipe Administrasi Badge */}
              <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-medium">
                {village.tipeAdministrasi || "DESA"}
              </span>
            </div>
            <p className="text-sm opacity-90">
              {village.subDistrictName}, {village.districtName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-white hover:bg-white/20"
            aria-label="Tutup panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-4" style={{ height: "calc(100% - 80px)" }}>
          {/* Profile Image */}
          {village.profileImage && (
            <div className="mb-6 overflow-hidden rounded-lg">
              <div className="relative aspect-video w-full bg-gray-100">
                <Image
                  src={village.profileImage}
                  alt={`Foto ${village.name}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 500px"
                  priority
                />
              </div>
            </div>
          )}

          {/* IDM Status Badge */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div
              className="rounded-full px-4 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: idmColor }}
            >
              {idmLabel}
            </div>
            {village.idmScore > 0 ? (
              <div className="text-sm text-gray-600">
                Skor: <span className="font-semibold">{village.idmScore.toFixed(4)}</span>
                {village.idmYear && <span className="ml-1 text-xs text-gray-400">({village.idmYear})</span>}
              </div>
            ) : isKelurahan ? (
              <div className="text-xs text-gray-400 italic">
                IDM tidak tersedia untuk kelurahan
              </div>
            ) : (
              <div className="flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle className="h-3 w-3" />
                <span>Data IDM belum tersedia</span>
              </div>
            )}
          </div>

          {/* Sub-indeks IDM: IKS, IKE, IKL */}
          {village.idmScore > 0 && (village.iksScore || village.ikeScore || village.iklScore) && (
            <div className="mb-6 grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3">
              {[
                { label: 'IKS', value: village.iksScore, title: 'Ketahanan Sosial' },
                { label: 'IKE', value: village.ikeScore, title: 'Ketahanan Ekonomi' },
                { label: 'IKL', value: village.iklScore, title: 'Ketahanan Lingkungan' },
              ].map(({ label, value, title }) => (
                <div key={label} className="text-center">
                  <p className="text-xs text-gray-500">{title}</p>
                  <p className="text-sm font-semibold text-gray-800">
                    {value != null ? value.toFixed(4) : '-'}
                  </p>
                  <p className="text-xs font-medium text-gray-400">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Statistics Grid */}
          <div className="mb-6 grid grid-cols-2 gap-4">
            {/* Luas Wilayah - Hektar (Primary) */}
            <StatCard
              icon={<Ruler className="h-5 w-5 text-green-600" />}
              label="Luas Wilayah"
              value={village.luasHektar ? formatNumber(Math.round(village.luasHektar)) : formatArea(village.area, "km2")}
              unit={village.luasHektar ? "Ha" : undefined}
            />
            
            {/* Luas dalam km² */}
            <StatCard
              icon={<Home className="h-5 w-5 text-teal-600" />}
              label="Luas (km²)"
              value={formatArea(village.area, "km2")}
            />
            
            {/* Jumlah Penduduk */}
            <StatCard
              icon={<Users className="h-5 w-5 text-blue-600" />}
              label="Jumlah Penduduk"
              value={hasPopulationData ? formatNumber(village.population) : "-"}
              unit={hasPopulationData ? "jiwa" : undefined}
              note={!hasPopulationData ? "Belum tersedia" : undefined}
            />
            
            {/* Kepadatan */}
            <StatCard
              icon={<TrendingUp className="h-5 w-5 text-purple-600" />}
              label="Kepadatan"
              value={density ? formatNumber(density) : "-"}
              unit={density ? "jiwa/km²" : undefined}
              note={!density ? "Belum tersedia" : undefined}
            />
          </div>

          {/* Location & Administrative Codes */}
          <div className="mb-6">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-800">
              <MapPin className="h-4 w-4" />
              Lokasi Administratif
            </h3>
            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 space-y-1">
              <p>
                <span className="text-gray-500">Kecamatan:</span>{" "}
                {village.subDistrictName}
              </p>
              <p>
                <span className="text-gray-500">Kabupaten/Kota:</span>{" "}
                {village.districtName}
              </p>
              <p>
                <span className="text-gray-500">Provinsi:</span> Nusa Tenggara Barat
              </p>
            </div>
          </div>
          
          {/* Kode BPS */}
          <div className="mb-6">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-800">
              <Hash className="h-4 w-4" />
              Kode Wilayah (BPS)
            </h3>
            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 space-y-1">
              <p>
                <span className="text-gray-500">Kode Desa:</span>{" "}
                <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-xs">
                  {village.kodeBpsDesa || village.code}
                </code>
              </p>
              {village.kodeBpsKecamatan && (
                <p>
                  <span className="text-gray-500">Kode Kecamatan:</span>{" "}
                  <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-xs">
                    {village.kodeBpsKecamatan}
                  </code>
                </p>
              )}
              {village.kodeBpsKabupaten && (
                <p>
                  <span className="text-gray-500">Kode Kabupaten:</span>{" "}
                  <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-xs">
                    {village.kodeBpsKabupaten}
                  </code>
                </p>
              )}
            </div>
          </div>

          {/* Data Availability Notice */}
          {(!hasPopulationData || !hasIdmData) && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 text-amber-600 shrink-0" />
                <div className="text-xs text-amber-800">
                  <p className="font-medium">Data belum lengkap</p>
                  <ul className="mt-1 list-disc list-inside space-y-0.5">
                    {!hasPopulationData && <li>Data populasi belum diimport</li>}
                    {!hasIdmData && <li>Data IDM belum diimport dari Kemendesa</li>}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-800">
              <Hash className="h-4 w-4" />
              Tambahan Informasi
            </h3>

          {/* Custom Fields / Informasi Tambahan */}
          <CustomFieldsDisplay customFields={village.customFields} />
        </div>
      </div>
    </>
  );
}

/**
 * Stat Card component for displaying individual statistics
 */
function StatCard({
  icon,
  label,
  value,
  unit,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
  note?: string;
}) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <div className="mb-1 flex items-center gap-2">
        {icon}
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <div className="text-lg font-bold text-gray-800">
        {value}
        {unit && <span className="ml-1 text-xs font-normal text-gray-500">{unit}</span>}
      </div>
      {note && <div className="mt-0.5 text-xs text-amber-600">{note}</div>}
    </div>
  );
}

/**
 * Custom Fields Display - Shows dynamic village information
 */
function CustomFieldsDisplay({ customFields }: { customFields?: { fieldKey: string; fieldLabel: string; fieldType: string; fieldValue: string; category: string }[] }) {
  if (!customFields || customFields.length === 0) {
    return (
      <div className="rounded-lg border-2 border-dashed border-gray-200 p-4 text-center text-sm text-gray-500">
        <p>Belum ada informasi tambahan</p>
        <p className="mt-1 text-xs">(Tambahkan melalui halaman Edit Desa)</p>
      </div>
    );
  }

  // Group fields by category
  const groupedFields = customFields.reduce((acc, field) => {
    const category = field.category || 'Lainnya';
    if (!acc[category]) acc[category] = [];
    acc[category].push(field);
    return acc;
  }, {} as Record<string, typeof customFields>);

  // Ensure URL has protocol
  const ensureProtocol = (url: string): string => {
    if (!url) return url;
    const trimmed = url.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    return `https://${trimmed}`;
  };

  // Render field value based on type
  const renderFieldValue = (field: VillageCustomFieldData) => {
    if (!field.fieldValue) return '-';
    
    switch (field.fieldType) {
      case 'NUMBER':
        const num = parseFloat(field.fieldValue);
        return isNaN(num) ? field.fieldValue : num.toLocaleString('id-ID');
      case 'URL':
        return (
          <a 
            href={ensureProtocol(field.fieldValue)} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Lihat →
          </a>
        );
      case 'EMAIL':
        return (
          <a 
            href={`mailto:${field.fieldValue}`}
            className="text-blue-600 hover:underline"
          >
            {field.fieldValue}
          </a>
        );
      case 'PHONE':
        return (
          <a 
            href={`tel:${field.fieldValue}`}
            className="text-blue-600 hover:underline"
          >
            {field.fieldValue}
          </a>
        );
      case 'DATE':
        try {
          return new Date(field.fieldValue).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
        } catch {
          return field.fieldValue;
        }
      default:
        return field.fieldValue;
    }
  };

  return (
    <div className="space-y-4">
      {Object.entries(groupedFields).map(([category, fields]) => (
        <div key={category} className="rounded-lg bg-gray-50 p-3">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
            {category}
          </h4>
          <div className="space-y-2">
            {fields.map((field) => (
              <div key={field.fieldKey} className="flex items-start justify-between gap-2 text-sm">
                <span className="text-gray-600">{field.fieldLabel}</span>
                <span className="font-medium text-gray-800 text-right">
                  {renderFieldValue(field)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default VillageDetailPanel;
