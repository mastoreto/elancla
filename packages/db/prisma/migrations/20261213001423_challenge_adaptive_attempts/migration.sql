-- AlterTable
ALTER TABLE "challenge_quiz_attempts" ADD COLUMN     "correctPoints" INTEGER,
ADD COLUMN     "questionIds" UUID[] DEFAULT ARRAY[]::UUID[];
