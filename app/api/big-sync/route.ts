/**
 * API Route: Sinkronisasi data batas desa dari BIG Geoservices
 *
 * POST /api/big-sync
 * Body: { mode: 'preview' | 'sync', kodeKabupaten?: string }
 *
 * - mode 'preview' : hanya cek jumlah fitur, tidak menyimpan ke DB
 * - mode 'sync'    : ambil & simpan data ke database (upsert)
 */

import { NextRequest, NextResponse } from "next/server";
import { getBIGFeatureCount, fetchBIGPage, KABUPATEN_NTB } from "@/services/big-geoservices";
import { syncBIGPage } from "@/actions/big-sync-actions";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const mode: "preview" | "sync" = body.mode ?? "preview";
    const kodeKabupaten: string | undefined = body.kodeKabupaten;

    // Bangun WHERE clause — KDPBPS & KDBBPS NULL di server BIG, gunakan WADMPR/WADMKK
    const kabupaten = KABUPATEN_NTB.find((k) => k.kodeBps === kodeKabupaten);
    const where = kabupaten
      ? `WADMPR = 'Nusa Tenggara Barat' AND WADMKK = '${kabupaten.nama}'`
      : `WADMPR = 'Nusa Tenggara Barat'`;

    // ── MODE PREVIEW ──────────────────────────────────────────────────────────
    if (mode === "preview") {
      const info = await getBIGFeatureCount(where);

      if (!info.reachable) {
        return NextResponse.json(
          { success: false, error: `Server BIG tidak dapat dijangkau: ${info.error}` },
          { status: 503 }
        );
      }

      const kabupatenLabel = kodeKabupaten
        ? KABUPATEN_NTB.find((k) => k.kodeBps === kodeKabupaten)?.nama ?? kodeKabupaten
        : "Seluruh NTB";

      return NextResponse.json({
        success: true,
        mode: "preview",
        wilayah: kabupatenLabel,
        totalFeatures: info.count,
        estimatedPages: Math.ceil(info.count / 4000),
        message: `Ditemukan ${info.count} desa/kelurahan di ${kabupatenLabel}`,
      });
    }

    // ── MODE SYNC ─────────────────────────────────────────────────────────────
    if (mode === "sync") {
      let totalFetched = 0;
      let totalImported = 0;
      let totalUpdated = 0;
      let totalSkipped = 0;
      const allErrors: string[] = [];

      let offset = 0;
      let hasMore = true;

      while (hasMore) {
        // Ambil satu halaman dari BIG API
        const page = await fetchBIGPage({ where, offset, recordCount: 4000 });

        if (page.features.length === 0) break;

        totalFetched += page.features.length;

        // Proses & simpan ke database via Server Action
        const result = await syncBIGPage(page.features);

        totalImported += result.imported;
        totalUpdated += result.updated;
        totalSkipped += result.skipped;
        allErrors.push(...result.errors);

        // Lanjut ke halaman berikutnya jika ada
        if (page.exceededTransferLimit && page.features.length === 4000) {
          offset += 4000;
        } else {
          hasMore = false;
        }
      }

      return NextResponse.json({
        success: true,
        mode: "sync",
        totalFetched,
        imported: totalImported,
        updated: totalUpdated,
        skipped: totalSkipped,
        errors: allErrors.slice(0, 20),
        message: `Sinkronisasi selesai: ${totalImported} baru, ${totalUpdated} diupdate, ${totalSkipped} dilewati`,
      });
    }

    return NextResponse.json({ success: false, error: "Mode tidak valid" }, { status: 400 });
  } catch (err) {
    console.error("[BIG Sync API]", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}

/** Cek status server BIG (GET) */
export async function GET() {
  const info = await getBIGFeatureCount();
  return NextResponse.json({
    reachable: info.reachable,
    totalDesaNTB: info.count,
    error: info.error ?? null,
    endpoint: "BIG Geoservices – Batas Wilayah Desa/Kelurahan 10K",
  });
}
