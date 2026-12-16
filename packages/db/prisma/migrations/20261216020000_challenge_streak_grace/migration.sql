-- CreateEnum
CREATE TYPE "ChallengeRecovery" AS ENUM ('ON_TIME', 'GRACE', 'HALVED');

-- AlterTable
ALTER TABLE "challenge_progress" ADD COLUMN     "recovery" "ChallengeRecovery" NOT NULL DEFAULT 'ON_TIME';

-- CreateTable
CREATE TABLE "challenge_streak_graces" (
    "id" UUID NOT NULL,
    "participantId" UUID NOT NULL,
    "editionId" UUID NOT NULL,
    "usedAt" TIMESTAMPTZ(3) NOT NULL,
    "coveredThroughDay" INTEGER NOT NULL,

    CONSTRAINT "challenge_streak_graces_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_streak_graces_editionId_idx" ON "challenge_streak_graces"("editionId");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_streak_graces_participantId_editionId_key" ON "challenge_streak_graces"("participantId", "editionId");

-- AddForeignKey
ALTER TABLE "challenge_streak_graces" ADD CONSTRAINT "challenge_streak_graces_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_streak_graces" ADD CONSTRAINT "challenge_streak_graces_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "challenge_editions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Security baseline (D-21): RLS and the app_runtime policy for the new table.
SELECT public.app_secure_tables();
