-- Migration: Update IDMStatus enum dari 5 kategori menjadi 3 kategori
-- Menambahkan nilai enum baru: MISKIN_EXTREME, MISKIN_ABSOLUT

-- Step 1: Add new enum values (idempotent)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'MISKIN_EXTREME' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'IDMStatus')) THEN
        ALTER TYPE "IDMStatus" ADD VALUE 'MISKIN_EXTREME';
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'MISKIN_ABSOLUT' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'IDMStatus')) THEN
        ALTER TYPE "IDMStatus" ADD VALUE 'MISKIN_ABSOLUT';
    END IF;
END $$;