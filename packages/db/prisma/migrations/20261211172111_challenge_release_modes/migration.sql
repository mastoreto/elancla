-- CreateEnum
CREATE TYPE "ChallengeReleaseMode" AS ENUM ('DAILY', 'ALL_AT_START');

-- AlterTable
ALTER TABLE "challenge_editions" ADD COLUMN     "firstActivatedAt" TIMESTAMPTZ(3),
ADD COLUMN     "releaseHour" INTEGER NOT NULL DEFAULT 6,
ADD COLUMN     "releaseMode" "ChallengeReleaseMode" NOT NULL DEFAULT 'DAILY';

-- The edition that is live today has been activated already.
UPDATE "challenge_editions" SET "firstActivatedAt" = now() WHERE "isActive" = true;
