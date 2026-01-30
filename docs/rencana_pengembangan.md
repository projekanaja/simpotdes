# Rencana Pengembangan & Implementasi: SIMPOTDES

## 1. Tahapan Pengembangan (Roadmap)

Proyek ini direncanakan selesai dalam waktu 4-6 bulan dengan tahapan sebagai berikut:

### Bulan 1: Analisis & Perancangan
- **Minggu 1-2:** Pengumpulan kebutuhan (Requirement Gathering) dari pemangku kepentingan (Dosen peneliti, Pemda Kabupaten di Lombok).
- **Minggu 3:** Survei ketersediaan data spasial batas desa se-Pulau Lombok (Sumber: BIG/BPS) dan data statistik potensi desa.
- **Minggu 4:** Desain UI/UX (Wireframe & High-fidelity Mockups) dan perancangan Database Schema.

### Bulan 2: Pengembangan Prototype (MVP)
- **Minggu 1-2:** Setup proyek Next.js, konfigurasi peta dasar (Leaflet/Mapbox), dan implementasi rendering GeoJSON statis.
- **Minggu 3-4:** Pembuatan fitur dasar pewarnaan wilayah (Choropleth) berdasarkan data dummy. Implementasi klik interaktif dasar.

### Bulan 3: Integrasi Data & Backend
- **Minggu 1-2:** Pengembangan database dan API untuk manajemen data desa dinamis.
- **Minggu 3:** Integrasi frontend dengan data real dari database.
- **Minggu 4:** Pembuatan Panel Informasi Detail (Widget Desa) yang menampilkan data lengkap.

### Bulan 4: Penyempurnaan & Admin Panel
- **Minggu 1-2:** Login sistem dan Dashboard Admin untuk input/edit data potensi desa.
- **Minggu 3:** Optimasi performa (Loading speed peta besar) dan responsivitas mobile.
- **Minggu 4:** Pengujian internal (Alpha Testing).

### Bulan 5: Evaluasi & Pelatihan
- **Minggu 1-2:** Perbaikan bug berdasarkan hasil testing (Bug fixing).
- **Minggu 3:** Pengujian pengguna (UAT) dengan pihak universitas/mitra.
- **Minggu 4:** Penyusunan panduan pengguna (User Manual).

## 2. Struktur Tim Pengembang
Untuk memastikan keberhasilan proyek, dibutuhkan tim dengan peran:
1. **Project Manager / Peneliti Utama:** Bertanggung jawab atas konsep, metodologi penelitian, dan koordinasi.
2. **GIS Specialist:** Bertanggung jawab atas pengolahan data spasial (Cleaning Shapefile, Konversi ke GeoJSON).
3. **Fullstack Developer (Next.js):** Mengembangkan aplikasi web (Frontend & Backend).
4. **UI/UX Designer:** Merancang antarmuka yang ramah pengguna.

## 3. Estimasi Kebutuhan Sumber Daya (Budgeting Proposal)
Berikut adalah komponen yang perlu dimasukkan dalam pengajuan dana:

1. **Biaya Infrastruktur:**
    - Sewa Server/Cloud Hosting (Bulanan/Tahunan).
    - Domain Name (simpotdes.com / subdomain kampus).
    - Biaya lisensi API Peta (jika menggunakan Mapbox versi berbayar/Enterprise).

2. **Biaya Pengembangan:**
    - Honorarium Programmer/Developer.
    - Biaya desain grafis & aset visual.

3. **Biaya Operasional:**
    - Perjalanan dinas (Survei data ke sampel desa di Lombok Barat, Tengah, Timur, Utara).
    - Workshop/FGD (Focus Group Discussion) perancangan sistem dengan stakeholder lokal.
    - Biaya penulisan laporan dan publikasi ilmiah.

## 4. Potensi Keberlanjutan (Sustainability)
Setelah masa pendanaan selesai, aplikasi dirancang agar mudah dikelola oleh pihak universitas atau diserahterimakan ke pemda terkait dengan biaya maintenance yang minimal (terutama jika menggunakan stack Open Source). Skema update data dapat dilakukan secara berkala oleh mahasiswa KKN atau aparat desa melalui Dashboard Admin yang telah disediakan.

## 5. Sumber Data Eksternal & Strategi Integrasi (Pre-Data)
Untuk memastikan sistem tidak kosong saat peluncuran awal, sistem akan diisi dengan data pre-existing yang disinkronkan dari sumber terbuka pemerintah:

### A. Data Indeks Desa Membangun (IDM) - Kemendesa
- **Link Akses:** [https://idm.kemendesa.go.id/status](https://idm.kemendesa.go.id/status)
- **Kegunaan:** Menentukan status pewarnaan peta dasar (Mandiri, Miskin, Berkembang, Tertinggal, Sangat Tertinggal).
- **Metode Sinkronisasi:** Import data tahunan (.xslx/.csv) dari publikasi data IDM Kemendesa untuk seluruh desa di Kab. Lombok Utara, Timur, Barat, Tengah, dan Kota Mataram.
- **Data yang diambil:** Status desa, nilai indeks ketahanan sosial, ekonomi, dan ekologi.

### B. Data Potensi Desa (PODES) & Kecamatan Dalam Angka - BPS
- **Link Akses:** [https://ntb.bps.go.id/](https://ntb.bps.go.id/) atau [NTB Satu Data](https://data.ntbprov.go.id/)
- **Kegunaan:** Mengisi widget informasi detail statistik dasar.
- **Metode Sinkronisasi:** Input manual massal (Bulk Insert) dari publikasi BPS Provinsi NTB terbaru atau akses dataset di portal NTB Satu Data.
- **Data yang diambil:** Jumlah penduduk, luas wilayah, komoditas unggulan pertanian/perkebunan (misal: Tembakau, Jagung, Mutiara).

### C. OpenStreetMap (OSM) / Google Maps Places
- **Link Akses:** [https://www.openstreetmap.org/](https://www.openstreetmap.org/) (Query via [Overpass Turbo](https://overpass-turbo.eu/))
- **Kegunaan:** Menampilkan titik lokasi fasilitas publik di widget detail desa tanpa perlu input manual.
- **Metode Sinkronisasi:** Pemanfaatan API atau Overpass Turbo (OSM Query).
- **Data yang diambil:** Lokasi sekolah, puskesmas, masjid, dan pasar desa yang sudah terdata secara global.

### D. Data Rawan Bencana (InaRisk) - BNPB
- **Link Akses:** [https://inarisk.bnpb.go.id/](https://inarisk.bnpb.go.id/) atau [GIS Layanan BNPB](https://gis.bnpb.go.id/server/rest/services/inarisk)
- **Kegunaan:** Layer peta khusus "Rawan Bencana" (Sangat relevan untuk Lombok pasca-gempa).
- **Metode Sinkronisasi:** Integrasi WMS (Web Map Service) jika tersedia, atau input data zona merah peta KRB (Kawasan Rawan Bencana).

### E. Peta Batas Wilayah Desa (Shapefile/GeoJSON)
- **Link Akses:** [Portal Tanah Air Indonesia (BIG)](https://tanahair.indonesia.go.id/portal-web/unduh)
- **Kegunaan:** Data fundamental untuk menggambar poligon wilayah desa di peta.
- **Metode Sinkronisasi:** Download Peta RBI (Rupa Bumi Indonesia) Skala 1:25.000 per wilayah, kemudian dikonversi menjadi GeoJSON.
