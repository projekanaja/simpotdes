/**
 * Map Constants - Configuration for Leaflet Map
 * Focused on Lombok Island, Indonesia
 */

import type { IDMStatus, ColorScale, LombokDistrict, Coordinates } from "@/types";

// ============================================
// MAP CONFIGURATION
// ============================================

/**
 * Default center point of Lombok Island
 */
export const LOMBOK_CENTER: Coordinates = {
  lat: -8.5833,
  lng: 116.3167,
};

/**
 * Default zoom levels
 */
export const MAP_ZOOM = {
  MIN: 8, // Minimum zoom
  ISLAND: 10, // View seluruh Pulau Lombok
  DISTRICT: 11, // View Kabupaten
  SUB_DISTRICT: 12, // View Kecamatan
  VILLAGE: 14, // View Desa
  DETAIL: 16, // View Detail
  MAX: 18, // Maximum zoom
} as const;

/**
 * Map bounds for Lombok Island (restrict panning)
 */
export const LOMBOK_BOUNDS = {
  north: -8.1,
  south: -8.95,
  east: 116.75,
  west: 115.8,
} as const;

// ============================================
// DISTRICT CENTERS
// ============================================

/**
 * Center coordinates for each district in Lombok
 */
export const DISTRICT_CENTERS: Record<LombokDistrict, Coordinates> = {
  LOMBOK_BARAT: { lat: -8.6167, lng: 116.1 },
  LOMBOK_TENGAH: { lat: -8.7167, lng: 116.2833 },
  LOMBOK_TIMUR: { lat: -8.55, lng: 116.55 },
  LOMBOK_UTARA: { lat: -8.35, lng: 116.45 },
  KOTA_MATARAM: { lat: -8.5833, lng: 116.1167 },
};

/**
 * District display names
 */
export const DISTRICT_NAMES: Record<LombokDistrict, string> = {
  LOMBOK_BARAT: "Kabupaten Lombok Barat",
  LOMBOK_TENGAH: "Kabupaten Lombok Tengah",
  LOMBOK_TIMUR: "Kabupaten Lombok Timur",
  LOMBOK_UTARA: "Kabupaten Lombok Utara",
  KOTA_MATARAM: "Kota Mataram",
};

// ============================================
// IDM COLOR SCALE
// ============================================

/**
 * Color scale for IDM Status (Choropleth Map) — 5 kategori resmi Kemendes
 */
export const IDM_COLOR_SCALE: ColorScale[] = [
  {
    status: "SANGAT_TERTINGGAL",
    color: "#dc2626", // Red-600
    label: "Sangat Tertinggal",
    description: "Skor IDM < 0,491",
  },
  {
    status: "TERTINGGAL",
    color: "#f97316", // Orange-500
    label: "Tertinggal",
    description: "Skor IDM 0,491 – 0,599",
  },
  {
    status: "BERKEMBANG",
    color: "#eab308", // Yellow-500
    label: "Berkembang",
    description: "Skor IDM 0,600 – 0,707",
  },
  {
    status: "MAJU",
    color: "#3b82f6", // Blue-500
    label: "Maju",
    description: "Skor IDM 0,708 – 0,808",
  },
  {
    status: "MANDIRI",
    color: "#22c55e", // Green-500
    label: "Mandiri",
    description: "Skor IDM > 0,808",
  },
];

/**
 * Get color by IDM status
 */
export function getIDMColor(status: IDMStatus): string {
  const scale = IDM_COLOR_SCALE.find((s) => s.status === status);
  return scale?.color ?? "#9ca3af"; // Gray-400 as fallback
}

/**
 * Get IDM status from score value — threshold resmi Kemendes PDTT
 */
export function getIDMStatusFromScore(score: number): IDMStatus {
  if (score > 0.808) return "MANDIRI";
  if (score >= 0.708) return "MAJU";
  if (score >= 0.600) return "BERKEMBANG";
  if (score >= 0.491) return "TERTINGGAL";
  return "SANGAT_TERTINGGAL";
}

/**
 * Get label by IDM status
 */
export function getIDMLabel(status: IDMStatus): string {
  const scale = IDM_COLOR_SCALE.find((s) => s.status === status);
  return scale?.label ?? "Tidak Diketahui";
}

// ============================================
// TILE LAYER
// ============================================

/**
 * OpenStreetMap tile URL
 */
export const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * OSM Attribution
 */
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
