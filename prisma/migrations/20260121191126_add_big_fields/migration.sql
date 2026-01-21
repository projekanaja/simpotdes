-- CreateEnum
CREATE TYPE "TipeAdministrasi" AS ENUM ('DESA', 'KELURAHAN');

-- AlterTable
ALTER TABLE "Village" ADD COLUMN     "fcode" TEXT,
ADD COLUMN     "kodeBpsDesa" TEXT,
ADD COLUMN     "kodeBpsKabupaten" TEXT,
ADD COLUMN     "kodeBpsKecamatan" TEXT,
ADD COLUMN     "kodeBpsProvinsi" TEXT,
ADD COLUMN     "kodeKabupaten" TEXT,
ADD COLUMN     "kodePumDesa" TEXT,
ADD COLUMN     "kodePumKecamatan" TEXT,
ADD COLUMN     "kodePumProvinsi" TEXT,
ADD COLUMN     "luasHektar" DOUBLE PRECISION,
ADD COLUMN     "metadata" TEXT,
ADD COLUMN     "remark" TEXT,
ADD COLUMN     "shapeArea" DOUBLE PRECISION,
ADD COLUMN     "shapeLength" DOUBLE PRECISION,
ADD COLUMN     "srsId" TEXT,
ADD COLUMN     "tipeAdministrasi" "TipeAdministrasi" NOT NULL DEFAULT 'DESA',
ADD COLUMN     "uupp" TEXT;

-- CreateIndex
CREATE INDEX "Village_districtName_idx" ON "Village"("districtName");

-- CreateIndex
CREATE INDEX "Village_kodeBpsDesa_idx" ON "Village"("kodeBpsDesa");

-- CreateIndex
CREATE INDEX "Village_kodePumDesa_idx" ON "Village"("kodePumDesa");
