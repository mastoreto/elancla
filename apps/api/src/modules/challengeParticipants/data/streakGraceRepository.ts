import { db } from "@ancla/db";

export interface StreakGraceRow {
  usedAt: Date;
  coveredThroughDay: number;
}

const graceSelect = { usedAt: true, coveredThroughDay: true } as const;

export function findStreakGrace(
  participantId: string,
  editionId: string,
): Promise<StreakGraceRow | null> {
  return db.challengeStreakGrace.findUnique({
    where: { participantId_editionId: { participantId, editionId } },
    select: graceSelect,
  });
}

/**
 * Spends the participant's grace save of an edition. Two completions racing for it end up with
 * the first one's row; the loser gets that row back.
 */
export function spendStreakGrace(input: {
  participantId: string;
  editionId: string;
  usedAt: Date;
  coveredThroughDay: number;
}): Promise<StreakGraceRow> {
  return db.challengeStreakGrace.upsert({
    where: {
      participantId_editionId: {
        participantId: input.participantId,
        editionId: input.editionId,
      },
    },
    create: input,
    update: {},
    select: graceSelect,
  });
}
