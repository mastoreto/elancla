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
  questionIds: string[];
  /** The open questions dealt (plan 1.16): their own serve counter, apart from the bank's. */
  openQuestionIds?: string[];
  questions: Prisma.InputJsonValue;
  startedAt: Date;
  expiresAt: Date;
}): Promise<QuizAttemptRow> {
  const { openQuestionIds = [], ...data } = input;
  try {
    // The serve counters move with the attempt, in one transaction: a lost race (the unique key)
    // rolls them back, so a question is counted once per attempt that exists.
    return await db.$transaction(async (tx) => {
      const attempt = await tx.challengeQuizAttempt.create({ data });
      await tx.challengeQuestion.updateMany({
        where: { id: { in: input.questionIds } },
        data: { timesServed: { increment: 1 } },
      });
      await tx.challengeOpenQuestion.updateMany({
        where: { id: { in: openQuestionIds } },
        data: { timesServed: { increment: 1 } },
      });
      return attempt;
    });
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
  correctPoints: number;
  penaltyPoints: number;
  points: number;
  flagReason: string | null;
}

/** A written answer stored with the attempt that closes (plan 1.16). */
export interface NewOpenAnswerRow {
  organizationId: string;
  questionId: string;
  position: number;
  text: string;
  verdict: "ALIGNED" | "PARTIAL" | "OFF" | null;
  points: number;
  feedback: string | null;
  model: string | null;
}

/**
 * Closes an open attempt with its grade and counts the hits on the bank questions. `false` when it
 * was closed in the meantime (a double submit): the first grade stands and nothing is counted twice,
 * and the written answers of the losing call are not stored.
 */
export function closeQuizAttempt(
  attemptId: string,
  grade: QuizAttemptGrade,
  correctQuestionIds: readonly string[],
  openAnswers: readonly NewOpenAnswerRow[] = [],
): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.challengeQuizAttempt.updateMany({
      where: { id: attemptId, submittedAt: null },
      data: grade,
    });
    if (count !== 1) return false;
    await tx.challengeQuestion.updateMany({
      where: { id: { in: [...correctQuestionIds] } },
      data: { timesCorrect: { increment: 1 } },
    });
    if (openAnswers.length > 0) {
      await tx.challengeOpenAnswer.createMany({
        data: openAnswers.map((answer) => ({ ...answer, attemptId })),
      });
    }
    return true;
  });
}

/** What the adaptive level reads of an attempt. */
export interface GradedAttemptRow {
  level: number;
  questions: unknown;
  answers: unknown;
}

/**
 * The participant's latest graded attempts in an edition, newest first: what decides their level.
 * A handful is enough, since only the last ten answers count.
 */
export function listGradedAttemptsForLevel(
  participantId: string,
  editionId: string,
  take: number,
): Promise<GradedAttemptRow[]> {
  return db.challengeQuizAttempt.findMany({
    where: {
      participantId,
      submittedAt: { not: null },
      devotional: { editionId },
    },
    orderBy: { submittedAt: "desc" },
    take,
    select: { level: true, questions: true, answers: true },
  });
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
  correctPoints: true,
  answers: true,
  leaves: true,
  forgivenAt: true,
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
    correctPoints: row.correctPoints,
    answeredCount: parseStoredAnswers(row.answers).filter(
      (answer) => answer !== null,
    ).length,
    // A forgiven attempt costs nothing: the leaves stay on record but no longer count.
    leaves: row.forgivenAt ? 0 : row.leaves.length,
    submitted: row.submittedAt !== null,
  };
}

export interface FlaggedAttemptRow {
  id: string;
  participantId: string;
  devotionalId: string;
  level: number;
  flagReason: string | null;
  leaves: Date[];
  points: number;
  submittedAt: Date | null;
  participant: { displayName: string | null; email: string | null };
}

/** The newest graded attempts of an edition that the server marked as irregular. */
export function listFlaggedAttemptRows(
  organizationId: string,
  editionId: string,
  take: number,
): Promise<FlaggedAttemptRow[]> {
  return db.challengeQuizAttempt.findMany({
    where: {
      flagReason: { not: null },
      submittedAt: { not: null },
      devotional: { organizationId, editionId },
    },
    orderBy: [{ submittedAt: "desc" }, { id: "asc" }],
    take,
    select: {
      id: true,
      participantId: true,
      devotionalId: true,
      level: true,
      flagReason: true,
      leaves: true,
      points: true,
      submittedAt: true,
      participant: { select: { displayName: true, email: true } },
    },
  });
}

/** What a pastoral review rewrites of a graded attempt. */
export interface QuizAttemptRegrade {
  correctCount: number;
  correctPoints: number;
  penaltyPoints: number;
  points: number;
}

export function saveQuizAttemptRegrade(
  client: Prisma.TransactionClient,
  attemptId: string,
  regrade: QuizAttemptRegrade,
): Promise<QuizAttemptRow> {
  return client.challengeQuizAttempt.update({
    where: { id: attemptId },
    data: regrade,
  });
}

/** The attempt a written answer belongs to, as a pastoral review regrades it. */
export function findQuizAttemptForRegrade(
  client: Prisma.TransactionClient,
  attemptId: string,
): Promise<QuizAttemptRow | null> {
  return client.challengeQuizAttempt.findUnique({ where: { id: attemptId } });
}
