-- CreateEnum
CREATE TYPE "TreasuryAccountKind" AS ENUM ('CASH', 'SAFE', 'BANK');

-- CreateEnum
CREATE TYPE "FundKind" AS ENUM ('GENERAL', 'MINISTRY', 'PROJECT');

-- CreateEnum
CREATE TYPE "TreasuryCategoryType" AS ENUM ('INCOME', 'EXPENSE');

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "legalAddress" TEXT,
ADD COLUMN     "legalName" TEXT,
ADD COLUMN     "legalPersonhoodNumber" TEXT,
ADD COLUMN     "taxId" TEXT;

-- CreateTable
CREATE TABLE "treasury_settings" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "startDate" DATE NOT NULL DEFAULT '2024-01-01 00:00:00 +00:00',
    "approvalQuorum" INTEGER NOT NULL DEFAULT 3,
    "retentionYears" INTEGER NOT NULL DEFAULT 5,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "treasury_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "banks" (
    "id" UUID NOT NULL,
    "organizationId" UUID,
    "country" CHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "banks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treasury_accounts" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "TreasuryAccountKind" NOT NULL,
    "bankId" UUID,
    "number" TEXT,
    "holder" TEXT,
    "currency" CHAR(3) NOT NULL,
    "openingBalance" DECIMAL(19,4) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "treasury_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funds" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "kind" "FundKind" NOT NULL,
    "name" TEXT NOT NULL,
    "ministryId" UUID,
    "projectId" UUID,
    "version" INTEGER NOT NULL DEFAULT 1,
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "funds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treasury_categories" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "type" "TreasuryCategoryType" NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "archivedAt" TIMESTAMPTZ(3),
    "createdById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "treasury_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "treasury_settings_organizationId_key" ON "treasury_settings"("organizationId");

-- CreateIndex
CREATE INDEX "banks_organizationId_idx" ON "banks"("organizationId");

-- CreateIndex
CREATE INDEX "banks_country_idx" ON "banks"("country");

-- CreateIndex
CREATE INDEX "treasury_accounts_organizationId_archivedAt_idx" ON "treasury_accounts"("organizationId", "archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "funds_ministryId_key" ON "funds"("ministryId");

-- CreateIndex
CREATE UNIQUE INDEX "funds_projectId_key" ON "funds"("projectId");

-- CreateIndex
CREATE INDEX "funds_organizationId_kind_idx" ON "funds"("organizationId", "kind");

-- CreateIndex
CREATE INDEX "treasury_categories_organizationId_type_sortOrder_idx" ON "treasury_categories"("organizationId", "type", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "treasury_categories_organizationId_type_name_key" ON "treasury_categories"("organizationId", "type", "name");

-- AddForeignKey
ALTER TABLE "treasury_settings" ADD CONSTRAINT "treasury_settings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banks" ADD CONSTRAINT "banks_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treasury_accounts" ADD CONSTRAINT "treasury_accounts_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treasury_accounts" ADD CONSTRAINT "treasury_accounts_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "banks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "funds" ADD CONSTRAINT "funds_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "funds" ADD CONSTRAINT "funds_ministryId_fkey" FOREIGN KEY ("ministryId") REFERENCES "ministries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treasury_categories" ADD CONSTRAINT "treasury_categories_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treasury_categories" ADD CONSTRAINT "treasury_categories_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill (D-49, D-69). Ids are v4 here (the client generates v7 for new rows); both are valid uuids.
-- One settings row per organization, with the D-69 defaults.
INSERT INTO "treasury_settings" ("id", "organizationId", "updatedAt")
SELECT gen_random_uuid(), "id", CURRENT_TIMESTAMP FROM "organizations"
ON CONFLICT ("organizationId") DO NOTHING;

-- The general fund of each organization.
INSERT INTO "funds" ("id", "organizationId", "kind", "name", "updatedAt")
SELECT gen_random_uuid(), o."id", 'GENERAL', 'Fondo general', CURRENT_TIMESTAMP
FROM "organizations" o
WHERE NOT EXISTS (
  SELECT 1 FROM "funds" f WHERE f."organizationId" = o."id" AND f."kind" = 'GENERAL'
);

-- One fund per existing ministry.
INSERT INTO "funds" ("id", "organizationId", "kind", "name", "ministryId", "updatedAt")
SELECT gen_random_uuid(), m."organizationId", 'MINISTRY', m."name", m."id", CURRENT_TIMESTAMP
FROM "ministries" m
ON CONFLICT ("ministryId") DO NOTHING;

-- Permissions (D-69): `movements:delete` becomes `void`, and the seeded treasury roles get the new
-- grants of their preset (see SYSTEM_ROLE_PRESETS). Roles created by hand are only renamed.
UPDATE "role_permissions" SET "action" = 'void'
WHERE "resource" = 'movements' AND "action" = 'delete';

-- The treasurer registers and voids, but the board approves.
DELETE FROM "role_permissions" rp
USING "roles" r
WHERE rp."roleId" = r."id" AND r."key" = 'treasurer'
  AND rp."resource" = 'movements' AND rp."action" = 'approve';

INSERT INTO "role_permissions" ("roleId", "resource", "action", "scope")
SELECT r."id", grants."resource", grants."action", 'all'
FROM "roles" r
JOIN (VALUES
  ('treasurer', 'movements', 'void'),
  ('treasurer', 'accounts', 'view'),
  ('treasurer', 'accounts', 'create'),
  ('treasurer', 'accounts', 'edit'),
  ('treasurer', 'accounts', 'delete'),
  ('treasurer', 'funds', 'view'),
  ('treasurer', 'funds', 'create'),
  ('treasurer', 'funds', 'edit'),
  ('treasurer', 'funds', 'delete'),
  ('treasurer', 'categories', 'view'),
  ('treasurer', 'categories', 'create'),
  ('treasurer', 'categories', 'edit'),
  ('treasurer', 'categories', 'delete'),
  ('treasurer', 'periods', 'close'),
  ('auditor', 'accounts', 'view'),
  ('auditor', 'funds', 'view'),
  ('auditor', 'categories', 'view'),
  ('auditor', 'movements.confidentialNotes', 'view'),
  ('board', 'accounts', 'view'),
  ('board', 'funds', 'view'),
  ('board', 'categories', 'view'),
  ('board', 'movements', 'approve'),
  ('board', 'periods', 'reopen'),
  ('board', 'periods', 'closeYear')
) AS grants("key", "resource", "action") ON r."key" = grants."key"
ON CONFLICT DO NOTHING;

-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();
