/**
 * Domain Types - Core entities for SIMPOTDES
 * Pure TypeScript, no framework dependencies (Clean Architecture - Domain Layer)
 */

// ============================================
// ENUMS & CONSTANTS
// ============================================

/**
 * Status IDM (Indeks Desa Membangun) — 5 kategori resmi Kemendes PDTT
 * Threshold skor: Sangat Tertinggal <0.491 | Tertinggal 0.491-0.599
 *                 Berkembang 0.600-0.707 | Maju 0.708-0.808 | Mandiri >0.808
 */
export type IDMStatus =
  | "SANGAT_TERTINGGAL"
  | "TERTINGGAL"
  | "BERKEMBANG"
  | "MAJU"
  | "MANDIRI";

/**
 * Kabupaten/Kota di Pulau Lombok
 */
export type LombokDistrict =
  | "LOMBOK_BARAT"
  | "LOMBOK_TENGAH"
  | "LOMBOK_TIMUR"
  | "LOMBOK_UTARA"
  | "KOTA_MATARAM";

/**
 * Layer types untuk peta choropleth
 */
export type MapLayerType =
  | "IDM_STATUS"
  | "POVERTY"
  | "AGRICULTURE"
  | "UKM"
  | "DISASTER_RISK";

// ============================================
// VALUE OBJECTS
// ============================================

/**
 * Koordinat geografis (WGS84)
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Bounding box untuk area peta
 */
export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
}

/**
 * Skor/Nilai indeks dengan range 0-100
 */
export interface IndexScore {
  value: number;
  label: string;
  year: number;
}

// ============================================
// ENTITIES
// ============================================

/**
 * Entity: Kabupaten/Kota
 */
export interface District {
  id: string;
  code: string; // Kode BPS
  name: string;
  type: "KABUPATEN" | "KOTA";
  capital: string; // Ibu kota
  area: number; // Luas wilayah (km²)
  population: number;
  totalVillages: number;
  coordinates: Coordinates; // Center point
}

/**
 * Entity: Kecamatan
 */
export interface SubDistrict {
  id: string;
  code: string; // Kode BPS
  name: string;
  districtId: string;
  area: number;
  population: number;
  totalVillages: number;
  coordinates: Coordinates;
}

/**
 * Entity: Desa/Kelurahan - Core Entity
 */
export interface Village {
  id: string;
  code: string; // Kode BPS (13 digit)
  name: string;
  type: "DESA" | "KELURAHAN";
  subDistrictId: string;
  districtId: string;

  // Basic Info
  headName?: string; // Nama Kepala Desa/Lurah
  area: number; // Luas wilayah (km²)
  population: number;
  householdCount: number;

  // IDM Data
  idmStatus: IDMStatus;
  idmScore: number; // 0-1 (nilai indeks)
  idmYear: number;

  // Coordinates
  coordinates: Coordinates; // Center point
}

/**
 * Entity: Statistik Detail Desa
 */
export interface VillageStatistics {
  villageId: string;
  year: number;

  // Demografi
  malePopulation: number;
  femalePopulation: number;
  populationDensity: number; // jiwa/km²

  // Ekonomi
  povertyRate: number; // Persentase penduduk miskin
  averageIncome?: number;
  ukmCount: number; // Jumlah UKM

  // Pertanian
  riceFieldArea?: number; // Luas sawah (Ha)
  primaryCommodity?: string; // Komoditas utama

  // Fasilitas
  schoolCount: number;
  healthFacilityCount: number;
  mosqueCount: number;

  // IDM Sub-indices
  socialResilienceIndex: number; // IKS (0-1)
  economicResilienceIndex: number; // IKE (0-1)
  environmentResilienceIndex: number; // IKL (0-1)
}

/**
 * Entity: Potensi Desa
 */
export interface VillagePotential {
  villageId: string;
  category: "PARIWISATA" | "PERTANIAN" | "PERIKANAN" | "KERAJINAN" | "LAINNYA";
  name: string;
  description: string;
  imageUrls: string[];
}

// ============================================
// GEOJSON TYPES
// ============================================

/**
 * Tipe Administrasi Desa/Kelurahan
 */
export type TipeAdministrasi = "DESA" | "KELURAHAN";

/**
 * GeoJSON Feature untuk Desa
 */
export interface VillageGeoJSONProperties {
  id: string;
  code: string;
  name: string;
  districtName: string;      // Kabupaten
  subDistrictName: string;   // Kecamatan
  idmStatus: IDMStatus;
  idmScore: number;
  iksScore?: number;
  ikeScore?: number;
  iklScore?: number;
  idmYear?: number;
  population: number;
  area: number;              // km²
  
  // Additional BIG fields
  tipeAdministrasi?: TipeAdministrasi;
  luasHektar?: number;
  kodeBpsDesa?: string | null;
  kodePumDesa?: string | null;
  kodeBpsKecamatan?: string | null;
  kodeBpsKabupaten?: string | null;
  centerLat?: number;
  centerLng?: number;
  
  // Media
  profileImage?: string | null;
  
  // Custom Fields (dynamic)
  customFields?: VillageCustomFieldData[];
}

/**
 * Custom field data untuk village
 */
export interface VillageCustomFieldData {
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  fieldValue: string;
  category: string;
}

export interface VillageFeature {
  type: "Feature";
  properties: VillageGeoJSONProperties;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

export interface VillageFeatureCollection {
  type: "FeatureCollection";
  features: VillageFeature[];
}

// ============================================
// UI/DISPLAY TYPES
// ============================================

/**
 * Color scale untuk choropleth map
 */
export interface ColorScale {
  status: IDMStatus;
  color: string;
  label: string;
  description: string;
}

/**
 * Map legend item
 */
export interface LegendItem {
  color: string;
  label: string;
  count?: number;
}

/**
 * Filter state untuk peta
 */
export interface MapFilterState {
  layerType: MapLayerType;
  district?: LombokDistrict;
  idmStatus?: IDMStatus[];
  searchQuery?: string;
}
