-- CreateEnum
CREATE TYPE "ChallengeChurchStatus" AS ENUM ('ACTIVE', 'HIDDEN');

-- CreateEnum
CREATE TYPE "ChallengeAdminRole" AS ENUM ('CHALLENGE', 'CHURCH');

-- AlterTable
ALTER TABLE "challenge_participants" ADD COLUMN     "churchId" UUID,
ADD COLUMN     "churchJoinedAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "challenge_quiz_attempts" ADD COLUMN     "forgivenAt" TIMESTAMPTZ(3),
ADD COLUMN     "forgivenBy" TEXT;

-- CreateTable
CREATE TABLE "challenge_churches" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isHost" BOOLEAN NOT NULL DEFAULT false,
    "status" "ChallengeChurchStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdByParticipantId" UUID,
    "fairPlayEnabled" BOOLEAN NOT NULL DEFAULT true,
    "fairPlayMessages" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_churches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_admins" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "participantId" UUID NOT NULL,
    "role" "ChallengeAdminRole" NOT NULL,
    "churchId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_admins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "challenge_churches_code_key" ON "challenge_churches"("code");

-- CreateIndex
CREATE INDEX "challenge_churches_organizationId_status_idx" ON "challenge_churches"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_churches_organizationId_dedupeKey_key" ON "challenge_churches"("organizationId", "dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_admins_participantId_key" ON "challenge_admins"("participantId");

-- CreateIndex
CREATE INDEX "challenge_admins_organizationId_idx" ON "challenge_admins"("organizationId");

-- CreateIndex
CREATE INDEX "challenge_admins_churchId_idx" ON "challenge_admins"("churchId");

-- CreateIndex
CREATE INDEX "challenge_participants_churchId_idx" ON "challenge_participants"("churchId");

-- AddForeignKey
ALTER TABLE "challenge_participants" ADD CONSTRAINT "challenge_participants_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "challenge_churches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_churches" ADD CONSTRAINT "challenge_churches_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_admins" ADD CONSTRAINT "challenge_admins_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_admins" ADD CONSTRAINT "challenge_admins_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_admins" ADD CONSTRAINT "challenge_admins_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "challenge_churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();

-- Plan 1.15: the church of the current edition becomes the host church ("El Ancla", code ANCLA7)
-- and every registered account joins it; anonymous devices stay without a church until they join.
-- Churches created later come from the app. Other organizations get theirs on first use.
INSERT INTO "challenge_churches" ("id", "organizationId", "name", "country", "city", "address", "dedupeKey", "code", "isHost")
SELECT gen_random_uuid(), o."id", 'El Ancla', 'UY', 'Montevideo', '', 'host', 'ANCLA7', true
FROM "organizations" o
WHERE EXISTS (SELECT 1 FROM "challenge_participants" p WHERE p."organizationId" = o."id")
ORDER BY o."createdAt"
LIMIT 1;

UPDATE "challenge_participants" p
SET "churchId" = c."id", "churchJoinedAt" = CURRENT_TIMESTAMP
FROM "challenge_churches" c
WHERE c."organizationId" = p."organizationId" AND c."isHost" AND p."email" IS NOT NULL;
