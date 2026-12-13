-- CreateTable
CREATE TABLE "challenge_quiz_attempts" (
    "id" UUID NOT NULL,
    "participantId" UUID NOT NULL,
    "devotionalId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "questions" JSONB NOT NULL,
    "startedAt" TIMESTAMPTZ(3) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "submittedAt" TIMESTAMPTZ(3),
    "answers" JSONB,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "leaves" TIMESTAMPTZ(3)[],
    "penaltyPoints" INTEGER NOT NULL DEFAULT 0,
    "points" INTEGER NOT NULL DEFAULT 0,
    "flagReason" TEXT,

    CONSTRAINT "challenge_quiz_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_quiz_attempts_devotionalId_idx" ON "challenge_quiz_attempts"("devotionalId");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_quiz_attempts_participantId_devotionalId_key" ON "challenge_quiz_attempts"("participantId", "devotionalId");

-- AddForeignKey
ALTER TABLE "challenge_quiz_attempts" ADD CONSTRAINT "challenge_quiz_attempts_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_quiz_attempts" ADD CONSTRAINT "challenge_quiz_attempts_devotionalId_fkey" FOREIGN KEY ("devotionalId") REFERENCES "challenge_devotionals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Security baseline (D-21): RLS and the app_runtime policy for the new table.
SELECT public.app_secure_tables();
