"use client";

/**
 * Halaman Sinkronisasi Data BIG Geoservices
 * Memungkinkan admin menarik data batas desa NTB langsung dari server BIG
 * tanpa perlu mengupload file GeoJSON secara manual.
 */

import { useState, useEffect, useCallback } from "react";
import {
  RefreshCw,
  Database,
  CloudDownload,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  BarChart3,
  ChevronDown,
} from "lucide-react";
import { PageHeader, Card } from "@/app/_components";
import { getBIGSyncStats } from "@/actions/big-sync-actions";
import { KABUPATEN_NTB } from "@/services/big-geoservices";

// ============================================================================
// Types
// ============================================================================

interface PreviewResult {
  wilayah: string;
  totalFeatures: number;
  estimatedPages: number;
  message: string;
}

interface SyncResult {
  totalFetched: number;
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
  message: string;
}

interface Stats {
  totalVillages: number;
  withGeometry: number;
  withoutGeometry: number;
  coveragePercent: number;
  byKabupaten: { name: string; count: number }[];
}

type SyncStatus = "idle" | "checking" | "preview" | "syncing" | "done" | "error";

// ============================================================================
// Component
// ============================================================================

export default function BIGSyncPage() {
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);
  const [selectedKabupaten, setSelectedKabupaten] = useState<string>("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const loadStats = useCallback(async () => {
    const res = await getBIGSyncStats();
    if (res.success && res.data) setStats(res.data);
  }, []);

  // Cek status server BIG saat halaman dimuat
  useEffect(() => {
    const checkServer = async () => {
      try {
        const res = await fetch("/api/big-sync");
        const data = await res.json();
        setServerReachable(data.reachable);
      } catch {
        setServerReachable(false);
      }
    };
    checkServer();
    loadStats();
  }, [loadStats]);

  const handlePreview = async () => {
    setStatus("checking");
    setPreview(null);
    setSyncResult(null);
    setErrorMsg("");

    try {
      const res = await fetch("/api/big-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "preview", kodeKabupaten: selectedKabupaten || undefined }),
      });
      const data = await res.json();

      if (!data.success) {
        setErrorMsg(data.error ?? "Gagal mengecek server BIG");
        setStatus("error");
        return;
      }

      setPreview(data);
      setStatus("preview");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan");
      setStatus("error");
    }
  };

  const handleSync = async () => {
    setStatus("syncing");
    setSyncResult(null);
    setErrorMsg("");

    try {
      const res = await fetch("/api/big-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sync", kodeKabupaten: selectedKabupaten || undefined }),
      });
      const data = await res.json();

      if (!data.success) {
        setErrorMsg(data.error ?? "Sinkronisasi gagal");
        setStatus("error");
        return;
      }

      setSyncResult(data);
      setStatus("done");
      await loadStats();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan");
      setStatus("error");
    }
  };

  const reset = () => {
    setStatus("idle");
    setPreview(null);
    setSyncResult(null);
    setErrorMsg("");
    setShowErrors(false);
  };

  const isBusy = status === "checking" || status === "syncing";

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Sinkronisasi BIG Geoservices"
        description="Tarik data batas desa NTB langsung dari server Badan Informasi Geospasial"
      />

      {/* Status Server */}
      <div className="flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm w-fit">
        {serverReachable === null && (
          <><RefreshCw className="h-4 w-4 animate-spin text-gray-400" /><span className="text-gray-500">Mengecek koneksi server BIG...</span></>
        )}
        {serverReachable === true && (
          <><CheckCircle2 className="h-4 w-4 text-emerald-500" /><span className="text-emerald-700 font-medium">Server BIG dapat dijangkau</span></>
        )}
        {serverReachable === false && (
          <><XCircle className="h-4 w-4 text-red-500" /><span className="text-red-700 font-medium">Server BIG tidak dapat dijangkau</span></>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Panel Kontrol */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Konfigurasi Sinkronisasi">
            {/* Pilih Wilayah */}
            <div className="mb-5">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Wilayah Sinkronisasi
              </label>
              <div className="relative">
                <select
                  value={selectedKabupaten}
                  onChange={(e) => { setSelectedKabupaten(e.target.value); reset(); }}
                  disabled={isBusy}
                  className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-4 py-2.5 pr-10 text-sm text-gray-800 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60"
                >
                  <option value="">Seluruh NTB (semua kabupaten/kota)</option>
                  {KABUPATEN_NTB.map((kab) => (
                    <option key={kab.kodeBps} value={kab.kodeBps}>
                      {kab.nama} ({kab.kodeBps})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-gray-400" />
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Pilih per kabupaten untuk mempercepat proses atau menghindari timeout.
              </p>
            </div>

            {/* Tombol Aksi */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handlePreview}
                disabled={isBusy || serverReachable === false}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "checking"
                  ? <><RefreshCw className="h-4 w-4 animate-spin" /> Mengecek...</>
                  : <><BarChart3 className="h-4 w-4" /> Cek Jumlah Data</>
                }
              </button>

              <button
                onClick={handleSync}
                disabled={isBusy || serverReachable === false}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "syncing"
                  ? <><RefreshCw className="h-4 w-4 animate-spin" /> Menyinkronkan...</>
                  : <><CloudDownload className="h-4 w-4" /> Mulai Sinkronisasi</>
                }
              </button>

              {(status !== "idle") && (
                <button
                  onClick={reset}
                  disabled={isBusy}
                  className="rounded-lg px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Progress Sync */}
            {status === "syncing" && (
              <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span className="font-medium">Sinkronisasi sedang berjalan...</span>
                </div>
                <p className="mt-1 text-xs text-blue-600">
                  Proses ini mungkin memerlukan beberapa menit tergantung jumlah data.
                  Jangan tutup halaman ini.
                </p>
              </div>
            )}

            {/* Hasil Preview */}
            {preview && status === "preview" && (
              <div className="mt-4 rounded-lg bg-amber-50 border border-amber-200 p-4">
                <h3 className="flex items-center gap-2 font-medium text-amber-800">
                  <AlertCircle className="h-4 w-4" />
                  Hasil Pengecekan
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-amber-600">Wilayah:</span>
                    <span className="ml-2 font-medium text-amber-900">{preview.wilayah}</span>
                  </div>
                  <div>
                    <span className="text-amber-600">Total Desa:</span>
                    <span className="ml-2 font-medium text-amber-900">{preview.totalFeatures.toLocaleString("id-ID")}</span>
                  </div>
                  <div>
                    <span className="text-amber-600">Estimasi Halaman:</span>
                    <span className="ml-2 font-medium text-amber-900">{preview.estimatedPages}</span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-amber-700">
                  Klik <strong>Mulai Sinkronisasi</strong> untuk menyimpan data ke database.
                </p>
              </div>
            )}

            {/* Hasil Sync */}
            {syncResult && status === "done" && (
              <div className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 p-4">
                <h3 className="flex items-center gap-2 font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  Sinkronisasi Selesai
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-y-2 text-sm sm:grid-cols-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-emerald-700">{syncResult.totalFetched}</p>
                    <p className="text-xs text-emerald-600">Diambil dari BIG</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-700">{syncResult.imported}</p>
                    <p className="text-xs text-blue-600">Desa Baru</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-violet-700">{syncResult.updated}</p>
                    <p className="text-xs text-violet-600">Diupdate</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-amber-700">{syncResult.skipped}</p>
                    <p className="text-xs text-amber-600">Dilewati</p>
                  </div>
                </div>

                {syncResult.errors.length > 0 && (
                  <div className="mt-3">
                    <button
                      onClick={() => setShowErrors(!showErrors)}
                      className="flex items-center gap-1 text-xs text-amber-700 hover:underline"
                    >
                      <ChevronDown className={`h-3 w-3 transition-transform ${showErrors ? "rotate-180" : ""}`} />
                      {syncResult.errors.length} peringatan
                    </button>
                    {showErrors && (
                      <ul className="mt-2 max-h-32 overflow-y-auto rounded bg-amber-100 p-2 text-xs text-amber-800 space-y-0.5">
                        {syncResult.errors.map((e, i) => <li key={i}>{e}</li>)}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Error */}
            {status === "error" && errorMsg && (
              <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-4 text-sm">
                <div className="flex items-center gap-2 font-medium text-red-700">
                  <XCircle className="h-4 w-4" /> Terjadi Kesalahan
                </div>
                <p className="mt-1 text-red-600">{errorMsg}</p>
              </div>
            )}
          </Card>

          {/* Informasi Sumber */}
          <Card title="Tentang BIG Geoservices">
            <div className="space-y-2 text-sm text-gray-600">
              <p>
                Data batas desa diambil dari layanan resmi{" "}
                <strong>Badan Informasi Geospasial (BIG)</strong> dengan skala{" "}
                <strong>1:10.000</strong>, yang merupakan data paling detail yang tersedia secara publik.
              </p>
              <div className="mt-3 rounded-lg bg-gray-50 p-3 font-mono text-xs break-all text-gray-500">
                https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/
                Administrasi_AR_KelDesa_10K/MapServer/0/query
                ?where=KDPBPS=&apos;52&apos;&amp;f=geojson
              </div>
              <ul className="mt-3 space-y-1 text-xs text-gray-500 list-disc list-inside">
                <li>Filter otomatis hanya wilayah NTB (kode provinsi <code>52</code>)</li>
                <li>Field kompatibel 100% dengan format BIG yang sudah ada di sistem</li>
                <li>Koordinat WGS84 (EPSG:4326), tidak memerlukan transformasi</li>
                <li>Paginasi otomatis (maks 4.000 record/request)</li>
              </ul>
            </div>
          </Card>
        </div>

        {/* Panel Statistik */}
        <div className="space-y-6">
          <Card title="Statistik Database">
            {!stats ? (
              <p className="py-4 text-center text-sm text-gray-400">Memuat statistik...</p>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-gray-50 p-3 text-center">
                    <Database className="mx-auto mb-1 h-5 w-5 text-gray-400" />
                    <p className="text-xl font-bold text-gray-800">{stats.totalVillages.toLocaleString("id-ID")}</p>
                    <p className="text-xs text-gray-500">Total Desa/Kel</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-3 text-center">
                    <MapPin className="mx-auto mb-1 h-5 w-5 text-emerald-500" />
                    <p className="text-xl font-bold text-emerald-700">{stats.withGeometry.toLocaleString("id-ID")}</p>
                    <p className="text-xs text-emerald-600">Ada Batas</p>
                  </div>
                </div>

                {/* Coverage bar */}
                <div>
                  <div className="mb-1 flex justify-between text-xs text-gray-500">
                    <span>Cakupan Batas Wilayah</span>
                    <span className="font-medium text-emerald-600">{stats.coveragePercent}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200">
                    <div
                      className="h-2 rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${stats.coveragePercent}%` }}
                    />
                  </div>
                </div>

                {/* Per Kabupaten */}
                {stats.byKabupaten.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-medium text-gray-500 uppercase tracking-wide">Per Kabupaten/Kota</h4>
                    <ul className="space-y-1.5 max-h-64 overflow-y-auto">
                      {stats.byKabupaten.map((k) => (
                        <li key={k.name} className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 truncate max-w-[70%]">{k.name || "(Belum diisi)"}</span>
                          <span className="font-medium text-gray-800">{k.count.toLocaleString("id-ID")}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  onClick={loadStats}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 py-1.5 text-xs text-gray-500 hover:bg-gray-50"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh Statistik
                </button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
