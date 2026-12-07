-- D-60: a site key belongs to a site (main web or summer challenge), not only to the church.

-- CreateEnum
CREATE TYPE "SiteKind" AS ENUM ('MAIN', 'CHALLENGE');

-- CreateTable
CREATE TABLE "sites" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "kind" "SiteKind" NOT NULL,
    "url" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sites_organizationId_kind_key" ON "sites"("organizationId", "kind");

-- AddForeignKey
ALTER TABLE "sites" ADD CONSTRAINT "sites_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Data: every church gets its main site and its challenge site.
INSERT INTO "sites" ("id", "organizationId", "kind", "updatedAt")
SELECT gen_random_uuid(), "organizations"."id", "kinds"."kind"::"SiteKind", CURRENT_TIMESTAMP
FROM "organizations"
CROSS JOIN (VALUES ('MAIN'), ('CHALLENGE')) AS "kinds"("kind")
ON CONFLICT DO NOTHING;

-- AlterTable: existing keys belong to the main site.
ALTER TABLE "site_api_keys" ADD COLUMN "siteId" UUID;

UPDATE "site_api_keys"
SET "siteId" = "sites"."id"
FROM "sites"
WHERE "sites"."organizationId" = "site_api_keys"."organizationId" AND "sites"."kind" = 'MAIN';

ALTER TABLE "site_api_keys" ALTER COLUMN "siteId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "site_api_keys_siteId_revokedAt_idx" ON "site_api_keys"("siteId", "revokedAt");

-- AddForeignKey
ALTER TABLE "site_api_keys" ADD CONSTRAINT "site_api_keys_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "sites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Security baseline (D-21): RLS and the app_runtime policy for the new table.
SELECT public.app_secure_tables();
