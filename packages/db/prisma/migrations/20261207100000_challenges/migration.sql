-- D-61: the summer challenge (editions and devotionals).


-- AlterEnum
ALTER TYPE "PersonContext" ADD VALUE 'DEVOTIONAL_AUTHOR';

-- AlterEnum
ALTER TYPE "EditorialContentType" ADD VALUE 'CHALLENGE_DEVOTIONAL';

-- CreateTable
CREATE TABLE "challenge_editions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "readings" JSONB NOT NULL DEFAULT '[]',
    "coverMediaId" UUID,
    "coverAlt" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "challenge_editions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_edition_translations" (
    "id" UUID NOT NULL,
    "editionId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "description" TEXT,
    "seoDescription" TEXT,

    CONSTRAINT "challenge_edition_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_devotionals" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "editionId" UUID NOT NULL,
    "firstLiveAt" TIMESTAMPTZ(3),
    "sanityDocumentId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_devotionals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "challenge_editions_organizationId_year_key" ON "challenge_editions"("organizationId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_edition_translations_editionId_locale_key" ON "challenge_edition_translations"("editionId", "locale");

-- CreateIndex
CREATE INDEX "challenge_devotionals_organizationId_editionId_idx" ON "challenge_devotionals"("organizationId", "editionId");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_devotionals_organizationId_sanityDocumentId_key" ON "challenge_devotionals"("organizationId", "sanityDocumentId");

-- AddForeignKey
ALTER TABLE "challenge_editions" ADD CONSTRAINT "challenge_editions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_edition_translations" ADD CONSTRAINT "challenge_edition_translations_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "challenge_editions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_devotionals" ADD CONSTRAINT "challenge_devotionals_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_devotionals" ADD CONSTRAINT "challenge_devotionals_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "challenge_editions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- One active edition per church (D-61): the challenge site shows only that one. Partial index,
-- like the default schedule set (D-27); Prisma does not model it.
CREATE UNIQUE INDEX "challenge_editions_one_active" ON "challenge_editions"("organizationId") WHERE "isActive";

-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();

-- Data: the seed never updates roles that already exist, so the content editor gets its new
-- permissions here. Publishing devotionals and activating an edition stay with the admin.
INSERT INTO "role_permissions" ("roleId", "resource", "action", "scope")
SELECT "roles"."id", "grants"."resource", "grants"."action", 'all'
FROM "roles"
CROSS JOIN (VALUES
  ('content.challenges', 'view'),
  ('content.challenges', 'create'),
  ('content.challenges', 'edit'),
  ('content.challenges', 'delete')
) AS "grants"("resource", "action")
WHERE "roles"."key" = 'content-editor'
ON CONFLICT DO NOTHING;
