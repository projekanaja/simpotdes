# 🗺️ Simpotdes Development Plan (Sistem Informasi Potensi Desa)

## 🎯 Project Overview
Simpotdes adalah platform Sistem Informasi Geospasial (GIS) terpadu untuk pemetaan, analisis, dan visualisasi potensi desa di **Provinsi Nusa Tenggara Barat (NTB)**. Proyek ini bertujuan untuk memfasilitasi pengambilan kebijakan berbasis data geospasial yang akurat, mencakup **10 Kabupaten/Kota** dan seluruh desa/kelurahan di NTB.

## 🌏 Scope Wilayah
| Atribut | Detail |
|---|---|
| Provinsi | Nusa Tenggara Barat (NTB) |
| Kode BPS | `52` |
| Jumlah Kab/Kota | 10 (8 Kabupaten + 2 Kota) |
| Estimasi Jumlah Desa | ±1.000 Desa/Kelurahan |
| Bounding Box | `[115.65, -9.10, 119.05, -8.08]` |
| Pusat Peta Default | `-8.65, 117.36` (Zoom 9) |

---

## 🚀 Milestones & Roadmap

### Phase 1: Geospatial Core (ACTIVE/DONE ✅)
*Fokus: Membangun fondasi pemetaan dan import data.*
- [x] Database dengan ekstensi PostGIS & Prisma setup.
- [x] Sistem import GeoJSON BIG (Badan Informasi Geospasial).
- [x] Deteksi centroid, area, dan pembersihan koordinat 3D.
- [x] Pencarian batas wilayah desa via OpenStreetMap (OSM).
- [ ] Visualisasi peta interaktif (Leaflet/Mapbox) untuk Admin.

### Phase 2: Village Data & Profiles (NEXT 🛠️)
*Fokus: Mengelola data non-spasial dan statistik desa.*
- [ ] Implementasi manajemen data kependudukan per desa.
- [ ] Sinkronisasi Indeks Desa Membangun (IDM) - Status & Skor.
- [ ] Penguatan sistem `VillageCustomField` (Dynamic Fields) agar desa bisa menambah atribut khusus sendiri (misal: jumlah traktor, jumlah UMKM).
- [ ] Dashboard statistik ringkasan per kecamatan/kabupaten.

### Phase 3: Potentials & Facilities Mapping (UPCOMING 📍)
*Fokus: Pemetaan mendalam aset desa.*
- [ ] Modul `VillagePotential`: Kategorisasi potensi (Wisata, Pertanian, Industri).
- [ ] Modul `PublicFacility`: Pemetaan titik fasilitas umum (Sekolah, Puskesmas, Kantor Desa).
- [ ] Fitur upload foto/media untuk setiap potensi dan fasilitas.
- [ ] Fitur filter peta berdasarkan kategori potensi/fasilitas.

### Phase 4: Analysis & Reporting (ADVANCED 📊)
*Fokus: Insight dan ekspor data.*
- [ ] Heatmap untuk kepadatan penduduk atau tingkat kemiskinan.
- [ ] Analisis jarak (Buffer analysis) antara penduduk dan fasilitas.
- [ ] Ekspor data profil desa ke PDF/Excel yang terstandarisasi.
- [ ] API publik untuk konsumsi data oleh aplikasi lain (Read-only).

### Phase 5: Public Portal & UI/UX (POLISHING ✨)
*Fokus: Aksesibilitas bagi warga dan publik.*
- [ ] Landing page publik yang informatif dan responsif.
- [ ] Peta publik untuk eksplorasi potensi desa.
- [ ] Sistem notifikasi/pengumuman per desa.
- [ ] Optimasi performa loading GeoJSON yang besar (Map tiles/Vector tiles).

---

## 🛠️ Technical Standards
- **Source Control:** Git (Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`).
- **Quality Control:** 
  - Gunakan `Zod` untuk validasi schema di Server Actions.
  - Linter: ESLint dengan aturan Next.js.
  - Dokumentasikan setiap fungsi GIS yang kompleks.
- **GIS Engine:** Leaflet (Open Source) atau Mapbox GL JS (Premium features).

---

## 📌 Maintenance Notes & Data Sources

### Sumber Data Utama
| Data | Sumber | Filter |
|---|---|---|
| Batas Desa GeoJSON | BIG Tanah Air (1:10.000) | `KDPBPS = '52'` |
| IDM (Indeks Desa Membangun) | Kemendes PDTT | Sheet NTB |
| Kependudukan | BPS NTB — ntb.bps.go.id | Per Kab/Kota |
| Potensi Wisata | Dinas Pariwisata NTB | — |
| Batas OSM | Nominatim + keyword `, NTB` | — |

### Konvensi Kode Wilayah NTB
| Kabupaten/Kota | Kode BPS |
|---|---|
| Kota Mataram | `5271` |
| Lombok Barat | `5201` |
| Lombok Tengah | `5202` |
| Lombok Timur | `5203` |
| Lombok Utara | `5208` |
| Sumbawa | `5204` |
| Sumbawa Barat | `5207` |
| Dompu | `5205` |
| Bima | `5206` |
| Kota Bima | `5272` |
