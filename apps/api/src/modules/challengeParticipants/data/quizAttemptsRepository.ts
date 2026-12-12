import { db, Prisma } from "@ancla/db";
import type { ScoredAttemptRow } from "../domain";
import { parseStoredAnswers } from "../domain";

export type QuizAttemptRow = Prisma.ChallengeQuizAttemptGetPayload<object>;

export function findQuizAttempt(
  participantId: string,
  devotionalId: string,
): Promise<QuizAttemptRow | null> {
  return db.challengeQuizAttempt.findUnique({
    where: { participantId_devotionalId: { participantId, devotionalId } },
  });
}

export function findQuizAttemptById(
  participantId: string,
  attemptId: string,
): Promise<QuizAttemptRow | null> {
  return db.challengeQuizAttempt.findFirst({
    where: { id: attemptId, participantId },
  });
}

/**
 * Creates the attempt, or returns the one that already exists: two requests racing to start the
 * same day end with a single attempt (the unique key).
 */
export async function createQuizAttempt(input: {
  participantId: string;
  devotionalId: string;
  locale: string;
  level: number;
  questions: Prisma.InputJsonValue;
  startedAt: Date;
  expiresAt: Date;
}): Promise<QuizAttemptRow> {
  try {
    return await db.challengeQuizAttempt.create({ data: input });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return db.challengeQuizAttempt.findUniqueOrThrow({
        where: {
          participantId_devotionalId: {
            participantId: input.participantId,
            devotionalId: input.devotionalId,
          },
        },
      });
    }
    throw error;
  }
}

export function replaceQuizLeaves(
  attemptId: string,
  leaves: Date[],
): Promise<QuizAttemptRow> {
  return db.challengeQuizAttempt.update({
    where: { id: attemptId },
    data: { leaves },
  });
}

/** What grading writes. */
export interface QuizAttemptGrade {
  submittedAt: Date;
  answers: (number | null)[];
  correctCount: number;
  penaltyPoints: number;
  points: number;
  flagReason: string | null;
}

/**
 * Closes an open attempt with its grade. `false` when it was closed in the meantime (a double
 * submit): the first grade stands.
 */
export async function closeQuizAttempt(
  attemptId: string,
  grade: QuizAttemptGrade,
): Promise<boolean> {
  const { count } = await db.challengeQuizAttempt.updateMany({
    where: { id: attemptId, submittedAt: null },
    data: grade,
  });
  return count === 1;
}

/** The attempts of a participant among `devotionalIds`, as scoring reads them. */
export async function listScoredAttempts(
  participantId: string,
): Promise<ScoredAttemptRow[]> {
  const rows = await db.challengeQuizAttempt.findMany({
    where: { participantId },
    select: scoredAttemptSelect,
  });
  return rows.map(toScoredAttemptRow);
}

export const scoredAttemptSelect = {
  devotionalId: true,
  level: true,
  correctCount: true,
  answers: true,
  leaves: true,
  submittedAt: true,
} satisfies Prisma.ChallengeQuizAttemptSelect;

export function toScoredAttemptRow(
  row: Prisma.ChallengeQuizAttemptGetPayload<{
    select: typeof scoredAttemptSelect;
  }>,
): ScoredAttemptRow {
  return {
    devotionalId: row.devotionalId,
    level: row.level,
    correctCount: row.correctCount,
    answeredCount: parseStoredAnswers(row.answers).filter(
      (answer) => answer !== null,
    ).length,
    leaves: row.leaves.length,
    submitted: row.submittedAt !== null,
  };
}
