-- CreateEnum
CREATE TYPE "ChallengeQuestionSource" AS ENUM ('AI', 'AUTHOR');

-- CreateEnum
CREATE TYPE "ChallengeQuestionStatus" AS ENUM ('PENDING', 'APPROVED', 'DISCARDED');

-- CreateEnum
CREATE TYPE "ChallengeQuestionBatchStatus" AS ENUM ('SUBMITTED', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ChallengeQuestionRequestStatus" AS ENUM ('PENDING', 'COLLECTED', 'FAILED');

-- CreateTable
CREATE TABLE "challenge_questions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "devotionalId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "correctIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "source" "ChallengeQuestionSource" NOT NULL,
    "status" "ChallengeQuestionStatus" NOT NULL DEFAULT 'PENDING',
    "model" TEXT,
    "batchId" UUID,
    "timesServed" INTEGER NOT NULL DEFAULT 0,
    "timesCorrect" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "challenge_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_question_batches" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "editionId" UUID NOT NULL,
    "providerBatchId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" "ChallengeQuestionBatchStatus" NOT NULL DEFAULT 'SUBMITTED',
    "error" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMPTZ(3),

    CONSTRAINT "challenge_question_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_question_requests" (
    "id" UUID NOT NULL,
    "batchId" UUID NOT NULL,
    "customId" TEXT NOT NULL,
    "devotionalId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "status" "ChallengeQuestionRequestStatus" NOT NULL DEFAULT 'PENDING',
    "error" TEXT,

    CONSTRAINT "challenge_question_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_questions_devotionalId_level_status_idx" ON "challenge_questions"("devotionalId", "level", "status");

-- CreateIndex
CREATE INDEX "challenge_questions_batchId_idx" ON "challenge_questions"("batchId");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_question_batches_providerBatchId_key" ON "challenge_question_batches"("providerBatchId");

-- CreateIndex
CREATE INDEX "challenge_question_batches_organizationId_editionId_idx" ON "challenge_question_batches"("organizationId", "editionId");

-- CreateIndex
CREATE INDEX "challenge_question_requests_devotionalId_level_status_idx" ON "challenge_question_requests"("devotionalId", "level", "status");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_question_requests_batchId_customId_key" ON "challenge_question_requests"("batchId", "customId");

-- AddForeignKey
ALTER TABLE "challenge_questions" ADD CONSTRAINT "challenge_questions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_questions" ADD CONSTRAINT "challenge_questions_devotionalId_fkey" FOREIGN KEY ("devotionalId") REFERENCES "challenge_devotionals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_questions" ADD CONSTRAINT "challenge_questions_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "challenge_question_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_question_batches" ADD CONSTRAINT "challenge_question_batches_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_question_batches" ADD CONSTRAINT "challenge_question_batches_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "challenge_editions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_question_requests" ADD CONSTRAINT "challenge_question_requests_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "challenge_question_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Data: the quizzes the authors wrote (the published revision of each devotional) become the first
-- approved questions of the bank, level 1. The NOT EXISTS makes a second run a no-op.
INSERT INTO "challenge_questions"
  ("id", "organizationId", "devotionalId", "locale", "level", "prompt", "options", "correctIndex",
   "explanation", "source", "status", "updatedAt")
SELECT
  gen_random_uuid(),
  revision."organizationId",
  revision."entityId",
  translation.key,
  1,
  question.value ->> 'prompt',
  ARRAY(
    SELECT option.text
    FROM jsonb_array_elements_text(question.value -> 'options') WITH ORDINALITY AS option(text, position)
    ORDER BY option.position
  ),
  (question.value ->> 'correctIndex')::integer,
  NULLIF(question.value ->> 'explanation', ''),
  'AUTHOR',
  'APPROVED',
  CURRENT_TIMESTAMP
FROM "content_revisions" AS revision
JOIN "challenge_devotionals" AS devotional ON devotional."id" = revision."entityId"
CROSS JOIN LATERAL jsonb_each(revision."snapshot" -> 'translations') AS translation(key, value)
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(translation.value -> 'quiz') = 'array' THEN translation.value -> 'quiz' ELSE '[]'::jsonb END
) AS question(value)
WHERE revision."contentType" = 'CHALLENGE_DEVOTIONAL'
  AND revision."state" IN ('PUBLISHED', 'PAUSED')
  AND NOT EXISTS (
    SELECT 1 FROM "challenge_questions" AS existing
    WHERE existing."devotionalId" = revision."entityId"
      AND existing."locale" = translation.key
      AND existing."source" = 'AUTHOR'
      AND existing."prompt" = question.value ->> 'prompt'
  );

-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();
