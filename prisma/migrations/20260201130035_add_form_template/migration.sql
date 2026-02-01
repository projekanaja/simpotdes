-- CreateEnum (idempotent for existing DBs)
DO $$
BEGIN
    CREATE TYPE "FieldType" AS ENUM ('TEXT', 'TEXTAREA', 'NUMBER', 'EMAIL', 'PHONE', 'URL', 'DATE', 'SELECT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE "VillageCustomField" (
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

-- CreateTable
CREATE TABLE "FieldTemplate" (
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

-- CreateTable
CREATE TABLE "FormTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormTemplateField" (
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

-- CreateIndex
CREATE INDEX "VillageCustomField_villageId_idx" ON "VillageCustomField"("villageId");

-- CreateIndex
CREATE INDEX "VillageCustomField_category_idx" ON "VillageCustomField"("category");

-- CreateIndex
CREATE UNIQUE INDEX "VillageCustomField_villageId_fieldKey_key" ON "VillageCustomField"("villageId", "fieldKey");

-- CreateIndex
CREATE UNIQUE INDEX "FieldTemplate_key_key" ON "FieldTemplate"("key");

-- CreateIndex
CREATE INDEX "FieldTemplate_category_idx" ON "FieldTemplate"("category");

-- CreateIndex
CREATE INDEX "FieldTemplate_isActive_idx" ON "FieldTemplate"("isActive");

-- CreateIndex
CREATE INDEX "FormTemplate_isDefault_idx" ON "FormTemplate"("isDefault");

-- CreateIndex
CREATE INDEX "FormTemplateField_formTemplateId_idx" ON "FormTemplateField"("formTemplateId");

-- AddForeignKey
ALTER TABLE "VillageCustomField" ADD CONSTRAINT "VillageCustomField_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "Village"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormTemplateField" ADD CONSTRAINT "FormTemplateField_formTemplateId_fkey" FOREIGN KEY ("formTemplateId") REFERENCES "FormTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
