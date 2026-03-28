-- Migration: IDMStatus dari 3 kategori kemiskinan ke 5 kategori IDM resmi Kemendes
-- Kategori baru: SANGAT_TERTINGGAL, TERTINGGAL, BERKEMBANG, MAJU, MANDIRI
-- Mapping: MISKIN_EXTREME → SANGAT_TERTINGGAL, MISKIN_ABSOLUT → TERTINGGAL, MANDIRI → MANDIRI

-- Step 1: Buat enum baru dengan 5 kategori IDM resmi
CREATE TYPE "IDMStatus_new" AS ENUM (
  'SANGAT_TERTINGGAL',
  'TERTINGGAL',
  'BERKEMBANG',
  'MAJU',
  'MANDIRI'
);

-- Step 2: Konversi data lama ke kategori baru
ALTER TABLE "Village" ALTER COLUMN "idmStatus" DROP DEFAULT;

ALTER TABLE "Village"
  ALTER COLUMN "idmStatus" TYPE "IDMStatus_new"
  USING (
    CASE "idmStatus"::text
      WHEN 'MISKIN_EXTREME' THEN 'SANGAT_TERTINGGAL'
      WHEN 'MISKIN_ABSOLUT' THEN 'TERTINGGAL'
      WHEN 'MANDIRI'        THEN 'MANDIRI'
      ELSE                       'BERKEMBANG'
    END
  )::"IDMStatus_new";

-- Step 3: Ganti enum lama
ALTER TYPE "IDMStatus" RENAME TO "IDMStatus_old";
ALTER TYPE "IDMStatus_new" RENAME TO "IDMStatus";
DROP TYPE "IDMStatus_old";

-- Step 4: Set default baru
ALTER TABLE "Village" ALTER COLUMN "idmStatus" SET DEFAULT 'BERKEMBANG';

-- Step 5: Tambah kolom skor sub-indeks IDM dan tahun data
ALTER TABLE "Village"
  ADD COLUMN IF NOT EXISTS "iksScore" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "ikeScore" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "iklScore" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "idmYear"  INTEGER;
