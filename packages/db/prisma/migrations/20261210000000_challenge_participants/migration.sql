-- CreateEnum
CREATE TYPE "ChallengeParticipantClient" AS ENUM ('WEB', 'ANDROID');

-- AlterTable
ALTER TABLE "challenge_edition_translations" ADD COLUMN     "badgeName" TEXT;

-- AlterTable
ALTER TABLE "challenge_editions" ADD COLUMN     "badgeMediaId" UUID,
ADD COLUMN     "reminderDefaultHour" INTEGER NOT NULL DEFAULT 7;

-- CreateTable
CREATE TABLE "challenge_participants" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "client" "ChallengeParticipantClient" NOT NULL,
    "locale" TEXT NOT NULL,
    "email" TEXT,
    "emailVerifiedAt" TIMESTAMPTZ(3),
    "displayName" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_participant_tokens" (
    "id" UUID NOT NULL,
    "participantId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_participant_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_progress" (
    "id" UUID NOT NULL,
    "participantId" UUID NOT NULL,
    "devotionalId" UUID NOT NULL,
    "readAt" TIMESTAMPTZ(3) NOT NULL,
    "quizAnswers" JSONB,

    CONSTRAINT "challenge_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_push_subscriptions" (
    "id" UUID NOT NULL,
    "participantId" UUID NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "reminderHour" INTEGER NOT NULL,
    "timezone" TEXT NOT NULL,
    "lastSentAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_email_codes" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "displayName" TEXT,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_email_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_participants_organizationId_lastSeenAt_idx" ON "challenge_participants"("organizationId", "lastSeenAt");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_participant_tokens_tokenHash_key" ON "challenge_participant_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "challenge_participant_tokens_participantId_idx" ON "challenge_participant_tokens"("participantId");

-- CreateIndex
CREATE INDEX "challenge_progress_devotionalId_idx" ON "challenge_progress"("devotionalId");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_progress_participantId_devotionalId_key" ON "challenge_progress"("participantId", "devotionalId");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_push_subscriptions_endpoint_key" ON "challenge_push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "challenge_push_subscriptions_participantId_idx" ON "challenge_push_subscriptions"("participantId");

-- CreateIndex
CREATE INDEX "challenge_email_codes_organizationId_email_idx" ON "challenge_email_codes"("organizationId", "email");

-- AddForeignKey
ALTER TABLE "challenge_participants" ADD CONSTRAINT "challenge_participants_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_participant_tokens" ADD CONSTRAINT "challenge_participant_tokens_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_progress" ADD CONSTRAINT "challenge_progress_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_progress" ADD CONSTRAINT "challenge_progress_devotionalId_fkey" FOREIGN KEY ("devotionalId") REFERENCES "challenge_devotionals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_push_subscriptions" ADD CONSTRAINT "challenge_push_subscriptions_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "challenge_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_email_codes" ADD CONSTRAINT "challenge_email_codes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;



-- One participant per email and church (D-62); anonymous participants have none. Partial index,
-- like the active edition (D-61); Prisma does not model it.
CREATE UNIQUE INDEX "challenge_participants_org_email" ON "challenge_participants"("organizationId", "email") WHERE "email" IS NOT NULL;

ALTER TABLE "challenge_editions" ADD CONSTRAINT "challenge_editions_reminder_hour" CHECK ("reminderDefaultHour" BETWEEN 0 AND 23);
ALTER TABLE "challenge_push_subscriptions" ADD CONSTRAINT "challenge_push_subscriptions_reminder_hour" CHECK ("reminderHour" BETWEEN 0 AND 23);

-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();
