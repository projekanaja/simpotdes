# Spesifikasi Teknis: SIMPOTDES

## 1. Arsitektur Sistem
Sistem akan dibangun menggunakan arsitektur web modern (Monulithic atau Microservices, disesuaikan skala) dengan pendekatan *Server-Side Rendering (SSR)* atau *Static Site Generation (SSG)* untuk performa maksimal dan SEO yang baik.

### Diagram Konseptual
[Client Browser] <--> [Next.js App Server] <--> [Database & Storage]

## 2. Pilihan Teknologi (Tech Stack)

### A. Frontend & Framework Aplikasi
- **Framework Utama:** Next.js (Versi terbaru).
- **Alasan Pemilihan:** Mendukung rendering hibrida (Server & Client), routing yang kuat, dan optimasi performa bawaan. Sangat cocok untuk aplikasi dashboard yang membutuhkan loading data cepat.
- **Bahasa Pemrograman:** TypeScript (Untuk keamanan tipe data dan kemudahan maintenance jangka panjang).
- **Styling UI:** Tailwind CSS.
  - Mempercepat proses styling dengan utilitas kelas.
  - Memudahkan pembuatan desain yang responsif (Mobile friendly) dan konsisten.
- **Komponen UI:** Shadcn/ui atau Radix UI (opsional) untuk komponen interaktif seperti Modal, Drawer (untuk detail desa), dan Dropdown filter yang aksesibel.

### B. Visualisasi Peta (GIS)
- **Library Peta:** React Leaflet atau MapLibre GL JS.
  - React Leaflet: Ringan, open-source, dan mudah dikustomisasi. Cocok untuk peta 2D standar.
  - MapLibre: Jika membutuhkan performa tinggi dengan teknologi WebGL atau peta 3D.
- **Base Map Provider:** OpenStreetMap (Gratis) atau Mapbox (Berbayar untuk kustomisasi tinggi).
- **Format Data Spasial:** GeoJSON / TopoJSON.
  - Data batas wilayah desa akan disimpan dalam format GeoJSON, mencakup seluruh desa di 5 Kabupaten/Kota di Lombok (Lombok Barat, Lombok Tengah, Lombok Timur, Lombok Utara, Kota Mataram).
  - Setiap fitur (poligon desa) di GeoJSON akan memiliki properti unik (ID Desa/Kode BPS) - (Total Estimasi +/- 600 Desa/Kelurahan).

### C. Backend & Database
- **API:** Next.js API Routes / Server Actions.
  - Membuat endpoint RESTful atau fungsi server untuk mengambil data desa dan data spasial.
- **Database:** PostgreSQL dengan ekstensi PostGIS (Sangat direkomendasikan).
  - PostGIS memungkinkan kueri spasial yang kompleks (misal: "cari desa dalam radius X km").
- **ORM (Object Relational Mapping):** Prisma.
  - Memudahkan interaksi antara aplikasi Next.js dengan database.

### D. Infrastruktur & Deployment
- **Hosting:** VPS mandiri (Ubuntu/Docker).
- **Version Control:** Git (GitHub).

## 3. Alur Kerja Data (Data Flow)
1. **Inisialisasi Peta:** Aplikasi memuat peta dasar (Base Map).
2. **Fetching Data Spasial:** Aplikasi mengambil data GeoJSON batas wilayah desa dari server/CDN.
3. **Fetching Data Atribut:** Aplikasi mengambil data statistik (kemiskinan, potensi, dll) dari Database melalui API.
4. **Data Merging:** Di sisi klien atau server, data GeoJSON digabungkan dengan data statistik berdasarkan ID Desa.
5. **Rendering:**
   - Peta merender poligon desa.
   - Fungsi pewarnaan (*Color Scale*) menentukan warna poligon berdasarkan nilai statistik (misal: Value < 40 = Merah, > 80 = Hijau).
6. **Interaksi:**
   - User klik poligon -> Event Handler menangkap ID Desa -> Mengambil data detail desa tersebut -> Menampilkan Widget/Drawer informasi.

## 4. Keamanan (Security)
- **Authentication:** NextAuth.js (Auth.js) untuk login admin/peneliti.
- **Authorization:** Pembatasan akses, di mana publik hanya bisa "Membaca/Melihat" peta, sedangkan Admin bisa "Mengubah" data.
- **Validasi Data:** Menggunakan Zod untuk validasi input data di sisi server.
