-- CreateEnum
CREATE TYPE "ChallengeOpenVerdict" AS ENUM ('ALIGNED', 'PARTIAL', 'OFF');

-- AlterTable
ALTER TABLE "challenge_settings" ADD COLUMN     "openQuestionsEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "challenge_open_questions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "devotionalId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "source" "ChallengeQuestionSource" NOT NULL,
    "status" "ChallengeQuestionStatus" NOT NULL DEFAULT 'PENDING',
    "model" TEXT,
    "timesServed" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "challenge_open_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_open_answers" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "verdict" "ChallengeOpenVerdict",
    "points" INTEGER NOT NULL DEFAULT 0,
    "feedback" TEXT,
    "model" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_open_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_open_questions_devotionalId_locale_status_idx" ON "challenge_open_questions"("devotionalId", "locale", "status");

-- CreateIndex
CREATE INDEX "challenge_open_answers_organizationId_createdAt_idx" ON "challenge_open_answers"("organizationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_open_answers_attemptId_questionId_key" ON "challenge_open_answers"("attemptId", "questionId");

-- AddForeignKey
ALTER TABLE "challenge_open_questions" ADD CONSTRAINT "challenge_open_questions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_open_questions" ADD CONSTRAINT "challenge_open_questions_devotionalId_fkey" FOREIGN KEY ("devotionalId") REFERENCES "challenge_devotionals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_open_answers" ADD CONSTRAINT "challenge_open_answers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_open_answers" ADD CONSTRAINT "challenge_open_answers_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "challenge_quiz_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_open_answers" ADD CONSTRAINT "challenge_open_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "challenge_open_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
┌─────────────────────────────────────────────────────────┐
│  Update available 7.10.1 -> 8.0.0-rc.43                 │
│                                                         │
│  This is a major update - please follow the guide at    │
│  https://pris.ly/d/major-version-upgrade                │
│                                                         │
│  Run the following to update                            │
│    npm i --save-dev prisma@latest                       │
│    npm i @prisma/client@latest                          │
└─────────────────────────────────────────────────────────┘


-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();
