-- CreateEnum (idempotent for existing DBs)
DO $$
BEGIN
    CREATE TYPE "FieldType" AS ENUM ('TEXT', 'TEXTAREA', 'NUMBER', 'EMAIL', 'PHONE', 'URL', 'DATE', 'SELECT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "VillageCustomField" (
    "id" TEXT NOT NULL,
    "villageId" TEXT NOT NULL,
    "fieldKey" TEXT NOT NULL,
    "fieldLabel" TEXT NOT NULL,
    "fieldType" "FieldType" NOT NULL DEFAULT 'TEXT',
    "fieldValue" TEXT,
    "fieldOrder" INTEGER NOT NULL DEFAULT 0,
    "category" TEXT NOT NULL DEFAULT 'Umum',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VillageCustomField_pkey" PRIMARY KEY ("id")
);

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "FieldTemplate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "type" "FieldType" NOT NULL DEFAULT 'TEXT',
    "options" JSONB,
    "placeholder" TEXT,
    "helpText" TEXT,
    "defaultValue" TEXT,
    "category" TEXT NOT NULL DEFAULT 'Umum',
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FieldTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "FormTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "FormTemplateField" (
    "id" TEXT NOT NULL,
    "formTemplateId" TEXT NOT NULL,
    "fieldKey" TEXT NOT NULL,
    "fieldLabel" TEXT NOT NULL,
    "fieldType" "FieldType" NOT NULL DEFAULT 'TEXT',
    "options" JSONB,
    "category" TEXT NOT NULL DEFAULT 'Umum',
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FormTemplateField_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "VillageCustomField_villageId_idx" ON "VillageCustomField"("villageId");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "VillageCustomField_category_idx" ON "VillageCustomField"("category");

-- CreateIndex (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS "VillageCustomField_villageId_fieldKey_key" ON "VillageCustomField"("villageId", "fieldKey");

-- CreateIndex (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS "FieldTemplate_key_key" ON "FieldTemplate"("key");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "FieldTemplate_category_idx" ON "FieldTemplate"("category");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "FieldTemplate_isActive_idx" ON "FieldTemplate"("isActive");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "FormTemplate_isDefault_idx" ON "FormTemplate"("isDefault");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "FormTemplateField_formTemplateId_idx" ON "FormTemplateField"("formTemplateId");

-- AddForeignKey (idempotent)
DO $$
BEGIN
    ALTER TABLE "VillageCustomField" ADD CONSTRAINT "VillageCustomField_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "Village"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey (idempotent)
DO $$
BEGIN
    ALTER TABLE "FormTemplateField" ADD CONSTRAINT "FormTemplateField_formTemplateId_fkey" FOREIGN KEY ("formTemplateId") REFERENCES "FormTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
