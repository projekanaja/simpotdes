/*
  Warnings:

  - The values [MAJU,BERKEMBANG,TERTINGGAL,SANGAT_TERTINGGAL] on the enum `IDMStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "IDMStatus_new" AS ENUM ('MISKIN_EXTREME', 'MISKIN_ABSOLUT', 'MANDIRI');
ALTER TABLE "public"."Village" ALTER COLUMN "idmStatus" DROP DEFAULT;
ALTER TABLE "Village" ALTER COLUMN "idmStatus" TYPE "IDMStatus_new" USING ("idmStatus"::text::"IDMStatus_new");
ALTER TYPE "IDMStatus" RENAME TO "IDMStatus_old";
ALTER TYPE "IDMStatus_new" RENAME TO "IDMStatus";
DROP TYPE "public"."IDMStatus_old";
ALTER TABLE "Village" ALTER COLUMN "idmStatus" SET DEFAULT 'MANDIRI';
COMMIT;

-- AlterTable
ALTER TABLE "Village" ALTER COLUMN "idmStatus" SET DEFAULT 'MANDIRI';
