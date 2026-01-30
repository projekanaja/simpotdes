# Konsep dan Ide Dasar: Aplikasi Pemetaan Potensi Desa (SIMPOTDES) Wilayah Lombok

## 1. Pendahuluan
Dokumen ini menguraikan konsep dasar pengembangan aplikasi berbasis web untuk pemetaan potensi desa, difokuskan pada wilayah **Pulau Lombok**. Aplikasi ini bertujuan untuk menyajikan data demografis, ekonomi, dan potensi sumber daya desa-desa di Lombok dalam bentuk visualisasi peta interaktif. Proyek ini diajukan sebagai bagian dari kegiatan penelitian/pengabdian masyarakat universitas untuk mendukung perencanaan pembangunan daerah berbasis data.

## 2. Latar Belakang Masalah
Wilayah Lombok memiliki keragaman potensi yang luar biasa, mulai dari pariwisata (misal: Mandalika, Sembalun, Tiga Gili) hingga pertanian dan kerajinan. Namun, seringkali data potensi desa tersaji dalam bentuk tabel atau laporan teks yang terpisah-pisah antar kabupaten. Hal ini menyulitkan dalam:
- Mengidentifikasi kesenjangan antar wilayah (misal: disparitas antara desa wisata miskin dengan desa tertinggal).
- Melakukan perencanaan bantuan atau program pembangunan yang tepat sasaran di tingkat desa se-Pulau Lombok.
- Mempromosikan potensi lokal secara terpadu kepada investor atau masyarakat luas.

## 3. Solusi yang Ditawarkan
Membangun aplikasi **SIMPOTDES (Sistem Informasi Pemetaan Potensi Desa)** berbasis web. Aplikasi ini akan memvisualisasikan data desa ke dalam peta digital dengan fitur utama:
- **Pewarnaan Wilayah (Choropleth Map):** Wilayah desa akan diwarnai berdasarkan indikator tertentu. Contoh:
  - **Merah:** Tingkat kemiskinan tinggi / Potensi rendah.
  - **Hijau:** Potensi ekonomi tinggi / Desa mandiri.
  - **Kuning:** Sedang berkembang.
- **Interaktivitas:** Pengguna dapat mengklik area desa di peta untuk memunculkan panel informasi detail.
- **Kustomisasi Data:** Informasi yang ditampilkan tidak hanya data standar (luas, jumlah penduduk), tetapi juga data kustom penelitian (skor potensi wisata, indeks SDM, komoditas utama).

## 4. Fitur Utama

### A. Peta Pemetaan Interaktif
- Tampilan peta responsif yang dapat di-zoom dan digeser.
- Layering data: Pengguna bisa memilih layer data yang ingin dilihat (misal: Layer Kemiskinan, Layer Pertanian, Layer UKM).
- Legenda warna yang dinamis sesuai data yang dipilih.

### B. Widget Detail Informasi Desa
Ketika pengguna mengklik satu wilayah desa, akan muncul *Side Panel* atau *Off-canvas Widget* yang berisi:
- **Profil Singkat:** Nama Desa, Kepala Desa, Luas Wilayah.
- **Statistik Utama:** Grafik sederhana (Pie chart/Bar chart) tentang demografi atau ekonomi.
- **Deskripsi Potensi:** Narasi tentang potensi unggulan desa.
- **Galeri Foto:** Foto keadaan desa atau produk unggulan.

### C. Dashboard Analitik (Khusus Admin/Peneliti)
- Halaman login khusus untuk mengelola data data desa.
- Fitur import/export data (misal dari Excel/CSV) untuk memperbarui indikator potensi.
- Manajemen batas wilayah (upload GeoJSON/Shapefile).

## 5. Manfaat
1. **Bagi Universitas:** Sebagai luaran penelitian yang aplikatif dan berdampak bagi masyarakat.
2. **Bagi Pemerintah Daerah:** Alat bantu pengambilan keputusan (Decision Export System) berbasis spasial.
3. **Bagi Masyarakat/Investor:** Informasi transparan mengenai peluang investasi dan kondisi desa.

## 6. Target Pengguna
- Pemerintah Provinsi NTB dan Kabupaten se-Pulau Lombok (Lobar, Loteng, Lotim, KLU, Mataram).
- Peneliti, Dosen, dan KKN Mahasiswa Universitas di Lombok.
- Calon Investor (Pariwisata, Agrobisnis) / Pelaku Usaha.
- Masyarakat Umum dan Wisatawan.
