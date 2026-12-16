import type { ChallengeRecoveryKind } from "@ancla/contracts";
import { type ChallengeRecovery, db, type Prisma } from "@ancla/db";

export interface ProgressRow {
  devotionalId: string;
  readAt: Date;
  quizAnswers: Prisma.JsonValue;
  recovery: ChallengeRecoveryKind;
}

const progressSelect = {
  devotionalId: true,
  readAt: true,
  quizAnswers: true,
  recovery: true,
} satisfies Prisma.ChallengeProgressSelect;

const RECOVERY_TO_DB = {
  on_time: "ON_TIME",
  grace: "GRACE",
  halved: "HALVED",
} as const satisfies Record<ChallengeRecoveryKind, ChallengeRecovery>;

const RECOVERY_FROM_DB = {
  ON_TIME: "on_time",
  GRACE: "grace",
  HALVED: "halved",
} as const satisfies Record<ChallengeRecovery, ChallengeRecoveryKind>;

export const toRecoveryKind = (
  recovery: ChallengeRecovery,
): ChallengeRecoveryKind => RECOVERY_FROM_DB[recovery];

function toProgressRow(
  row: Prisma.ChallengeProgressGetPayload<{ select: typeof progressSelect }>,
): ProgressRow {
  return { ...row, recovery: toRecoveryKind(row.recovery) };
}

export async function listProgressRows(
  participantId: string,
): Promise<ProgressRow[]> {
  const rows = await db.challengeProgress.findMany({
    where: { participantId },
    select: progressSelect,
  });
  return rows.map(toProgressRow);
}

/**
 * The first reading is kept, with the recovery it was given; answers are replaced when sent
 * again. Returns the row as stored.
 */
export async function saveProgressRow(input: {
  participantId: string;
  devotionalId: string;
  readAt: Date;
  quizAnswers: number[] | undefined;
  /** For a row that does not exist yet; an existing row keeps its own. */
  recovery: ChallengeRecoveryKind;
}): Promise<ProgressRow> {
  const row = await db.challengeProgress.upsert({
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
      recovery: RECOVERY_TO_DB[input.recovery],
    },
    update: input.quizAnswers ? { quizAnswers: input.quizAnswers } : {},
    select: progressSelect,
  });
  return toProgressRow(row);
}

export async function findProgressRow(
  participantId: string,
  devotionalId: string,
): Promise<ProgressRow | null> {
  const row = await db.challengeProgress.findUnique({
    where: { participantId_devotionalId: { participantId, devotionalId } },
    select: progressSelect,
  });
  return row ? toProgressRow(row) : null;
}
