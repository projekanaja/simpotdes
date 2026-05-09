/**
 * BIG Geoservices - Layanan REST API Badan Informasi Geospasial
 *
 * Mengambil data batas desa/kelurahan langsung dari server BIG
 * tanpa perlu download file GeoJSON secara manual.
 *
 * @see https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/Administrasi_AR_KelDesa_10K/MapServer/0
 */

// ============================================================================
// Konstanta
// ============================================================================

const BIG_BASE_URL =
  "https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/Administrasi_AR_KelDesa_10K/MapServer/0";

/** Filter provinsi NTB — KDPBPS NULL di server BIG, gunakan WADMPR */
const FILTER_PROVINSI_NTB = "WADMPR = 'Nusa Tenggara Barat'";

/** Batas maksimum record per request dari BIG API */
const MAX_RECORD_COUNT = 4000;

// ============================================================================
// Types
// ============================================================================

export interface BIGQueryOptions {
  /** Filter WHERE clause SQL (default: seluruh NTB) */
  where?: string;
  /** Jumlah record per halaman (max 4000) */
  recordCount?: number;
  /** Offset paginasi */
  offset?: number;
  /** Kode BPS Kabupaten untuk filter per kabupaten */
  kodeKabupaten?: string;
}

export interface BIGSyncResult {
  success: boolean;
  /** Total fitur yang diambil dari API */
  totalFetched: number;
  /** Desa/kelurahan yang berhasil diimport baru */
  imported: number;
  /** Desa/kelurahan yang berhasil diupdate */
  updated: number;
  /** Fitur yang dilewati karena error atau data tidak lengkap */
  skipped: number;
  /** Daftar error (maks 20) */
  errors: string[];
  error?: string;
}

export interface BIGFeatureProperties {
  OBJECTID: number;
  NAMOBJ: string;
  FCODE: string;
  REMARK: string | null;
  METADATA: string | null;
  SRS_ID: string | null;
  KDBBPS: string | null;
  KDCBPS: string | null;
  KDCPUM: string;
  KDEBPS: string | null;
  KDEPUM: string;
  KDPBPS: string | null;
  KDPKAB: string;
  KDPPUM: string;
  LUASWH: number;
  TIPADM: number;
  WADMKC: string;
  WADMKD: string;
  WADMKK: string;
  WADMPR: string;
  WIADKC: string | null;
  WIADKK: string | null;
  WIADPR: string | null;
  WIADKD: string | null;
  UUPP: string | null;
  LUAS: number | null;
}

export interface BIGGeoJSONFeature {
  type: "Feature";
  id: number;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
  properties: BIGFeatureProperties;
}

export interface BIGGeoJSONFeatureCollection {
  type: "FeatureCollection";
  features: BIGGeoJSONFeature[];
  exceededTransferLimit?: boolean;
}

export interface BIGServerInfo {
  /** Total jumlah fitur yang tersedia sesuai filter */
  count: number;
  /** Apakah server dapat diakses */
  reachable: boolean;
  error?: string;
}

// ============================================================================
// Fungsi Utama
// ============================================================================

/**
 * Cek jumlah total desa/kelurahan NTB yang tersedia di server BIG
 */
export async function getBIGFeatureCount(
  where = FILTER_PROVINSI_NTB
): Promise<BIGServerInfo> {
  try {
    const params = new URLSearchParams({
      where,
      returnCountOnly: "true",
      f: "json",
    });

    const res = await fetch(`${BIG_BASE_URL}/query?${params}`, {
      signal: AbortSignal.timeout(15_000),
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      return { count: 0, reachable: false, error: `HTTP ${res.status}` };
    }

    const data = await res.json();

    if (data.error) {
      return { count: 0, reachable: false, error: data.error.message };
    }

    return { count: data.count ?? 0, reachable: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return { count: 0, reachable: false, error: msg };
  }
}

/**
 * Ambil satu halaman data GeoJSON dari BIG API
 */
export async function fetchBIGPage(
  options: BIGQueryOptions = {}
): Promise<BIGGeoJSONFeatureCollection> {
  const {
    where = FILTER_PROVINSI_NTB,
    recordCount = MAX_RECORD_COUNT,
    offset = 0,
    kodeKabupaten,
  } = options;

  // KDBBPS NULL di server BIG — filter kabupaten via WADMKK
  const kabupaten = KABUPATEN_NTB.find((k) => k.kodeBps === kodeKabupaten);
  const finalWhere = kabupaten
    ? `${where} AND WADMKK = '${kabupaten.nama}'`
    : where;

  const params = new URLSearchParams({
    where: finalWhere,
    outFields: "*",
    f: "geojson",
    outSR: "4326",
    resultOffset: String(offset),
    resultRecordCount: String(Math.min(recordCount, MAX_RECORD_COUNT)),
  });

  const res = await fetch(`${BIG_BASE_URL}/query?${params}`, {
    signal: AbortSignal.timeout(60_000),
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`BIG API error: HTTP ${res.status} ${res.statusText}`);
  }

  const data: BIGGeoJSONFeatureCollection = await res.json();

  if (!data.features) {
    throw new Error("Respons BIG API tidak valid: tidak ada field 'features'");
  }

  return data;
}

/**
 * Ambil SEMUA data desa NTB dari BIG API dengan paginasi otomatis.
 * Memanggil callback setiap halaman diterima (untuk progress reporting).
 *
 * @param onPageFetched - Dipanggil setiap kali satu halaman selesai diambil
 * @param options - Opsi filter query
 */
export async function fetchAllBIGVillagesNTB(
  onPageFetched?: (page: BIGGeoJSONFeatureCollection, pageIndex: number) => void,
  options: Omit<BIGQueryOptions, "offset"> = {}
): Promise<BIGGeoJSONFeature[]> {
  const allFeatures: BIGGeoJSONFeature[] = [];
  let offset = 0;
  let pageIndex = 0;
  let hasMore = true;

  while (hasMore) {
    const page = await fetchBIGPage({ ...options, offset });

    if (page.features.length === 0) break;

    allFeatures.push(...page.features);
    onPageFetched?.(page, pageIndex);

    // Lanjut ke halaman berikutnya jika ada indikasi data terpotong
    if (page.exceededTransferLimit && page.features.length === MAX_RECORD_COUNT) {
      offset += MAX_RECORD_COUNT;
      pageIndex++;
    } else {
      hasMore = false;
    }
  }

  return allFeatures;
}

/**
 * Konversi BIG GeoJSON Feature Collection ke format string
 * yang kompatibel dengan fungsi importBIGGeoJSON() yang sudah ada
 */
export function bigFeaturesToGeoJSONString(
  features: BIGGeoJSONFeature[]
): string {
  const collection: BIGGeoJSONFeatureCollection = {
    type: "FeatureCollection",
    features,
  };
  return JSON.stringify(collection);
}

/**
 * Daftar 10 Kabupaten/Kota NTB beserta kode BPS-nya
 * Berguna untuk sinkronisasi per kabupaten
 */
export const KABUPATEN_NTB = [
  { nama: "Kota Mataram",   kodeBps: "5271" },
  { nama: "Lombok Barat",   kodeBps: "5201" },
  { nama: "Lombok Tengah",  kodeBps: "5202" },
  { nama: "Lombok Timur",   kodeBps: "5203" },
  { nama: "Lombok Utara",   kodeBps: "5208" },
  { nama: "Sumbawa",        kodeBps: "5204" },
  { nama: "Sumbawa Barat",  kodeBps: "5207" },
  { nama: "Dompu",          kodeBps: "5205" },
  { nama: "Bima",           kodeBps: "5206" },
  { nama: "Kota Bima",      kodeBps: "5272" },
] as const;
