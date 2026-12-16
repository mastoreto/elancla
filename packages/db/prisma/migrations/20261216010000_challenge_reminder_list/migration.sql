-- AlterTable
ALTER TABLE "challenge_participants" ADD COLUMN     "releaseNotice" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reminders" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "challenge_push_subscriptions" ADD COLUMN     "sent" JSONB NOT NULL DEFAULT '{}';

-- Carry over: the single hour of each person's oldest subscription becomes their first reminder.
UPDATE "challenge_participants" AS participant
SET "reminders" = jsonb_build_array(
  jsonb_build_object(
    'id', gen_random_uuid()::text,
    'hour', oldest."reminderHour",
    'minute', 0,
    'enabled', true
  )
)
FROM (
  SELECT DISTINCT ON ("participantId") "participantId", "reminderHour"
  FROM "challenge_push_subscriptions"
  ORDER BY "participantId", "createdAt"
) AS oldest
WHERE oldest."participantId" = participant."id";

-- AlterTable
ALTER TABLE "challenge_push_subscriptions" DROP COLUMN "lastSentAt",
DROP COLUMN "reminderHour";
