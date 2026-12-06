-- AlterTable
ALTER TABLE "recurring_activities" ADD COLUMN     "activeFrom" DATE,
ADD COLUMN     "activeTo" DATE,
ADD COLUMN     "showOnHome" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: the home lists today the service times (worship, Bible school); keep it the same.
UPDATE "recurring_activities" SET "showOnHome" = true WHERE "serviceKind" IS NOT NULL;
