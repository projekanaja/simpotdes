# Simpotdes Docker Setup

Berikut adalah panduan untuk menjalankan aplikasi Simpotdes menggunakan Docker.

## Persyaratan

- Docker
- Docker Compose

## Struktur

Setup ini terdiri dari 3 service:
1. **db**: Database PostgreSQL dengan ekstensi PostGIS.
2. **migrate**: Service ephemeral yang berjalan sekali untuk melakukan migrasi database dan seeding data awal.
3. **app**: Aplikasi Next.js yang berjalan di port 3000.

## Cara Menjalankan

1. Pastikan Anda memiliki file `.env` (bisa copy dari `.env.example`).
   Pastikan variabel berikut diset atau gunakan default dari docker-compose:
   ```env
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=postgres
   POSTGRES_DB=simpotdes
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_key_here
   ```

2. Jalankan perintah:
   ```bash
   docker-compose up -d --build
   ```

3. Tunggu beberapa saat. Service `migrate` akan berjalan terlebih dahulu untuk inisialisasi database.
   Anda bisa memantau log migrasi dengan:
   ```bash
   docker-compose logs -f migrate
   ```

4. Setelah migrasi selesai, aplikasi akan tersedia di [http://localhost:3000](http://localhost:3000).

## Troubleshooting

- **Database Error**: Jika aplikasi gagal connect ke database, pastikan service `migrate` telah selesai berjalan dengan sukses.
- **Maps Error**: Pastikan `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` sudah diset saat build image, karena Next.js membutuhkan environment variable ini saat waktu build (build time) untuk disisipkan ke kode client-side.

## Maintenance

Untuk update aplikasi setelah ada perubahan kode:
```bash
docker-compose up -d --build --no-deps app
```

Untuk reset database (HATI-HATI: Data akan hilang):
```bash
docker-compose down -v
docker-compose up -d --build
```
