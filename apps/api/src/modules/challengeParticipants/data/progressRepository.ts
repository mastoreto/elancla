import { db, type Prisma } from "@ancla/db";

export interface ProgressRow {
  devotionalId: string;
  readAt: Date;
  quizAnswers: Prisma.JsonValue;
}

export function listProgressRows(
  participantId: string,
): Promise<ProgressRow[]> {
  return db.challengeProgress.findMany({
    where: { participantId },
    select: { devotionalId: true, readAt: true, quizAnswers: true },
  });
}

/** The first reading is kept; answers are replaced when sent again. */
export async function saveProgressRow(input: {
  participantId: string;
  devotionalId: string;
  readAt: Date;
  quizAnswers: number[] | undefined;
}): Promise<void> {
  await db.challengeProgress.upsert({
    where: {
      participantId_devotionalId: {
        participantId: input.participantId,
        devotionalId: input.devotionalId,
      },
    },
    create: {
      participantId: input.participantId,
      devotionalId: input.devotionalId,
      readAt: input.readAt,
      quizAnswers: input.quizAnswers,
    },
    update: input.quizAnswers ? { quizAnswers: input.quizAnswers } : {},
  });
}

export function findProgressRow(
  participantId: string,
  devotionalId: string,
): Promise<ProgressRow | null> {
  return db.challengeProgress.findUnique({
    where: { participantId_devotionalId: { participantId, devotionalId } },
    select: { devotionalId: true, readAt: true, quizAnswers: true },
  });
}
