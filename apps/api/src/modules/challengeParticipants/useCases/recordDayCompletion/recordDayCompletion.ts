import {
  type ChallengeRecoveryKind,
  lateDayRecovery,
  NO_GRACE_USED,
} from "@ancla/contracts";
import {
  findProgressRow,
  findStreakGrace,
  listProgressRows,
  type ProgressRow,
  saveProgressRow,
  spendStreakGrace,
} from "../../data";
import { resolveRecovery } from "../../domain";
import type { EditionDay } from "../loadEditionDays";

/**
 * Stores that a participant completed a day of the active edition. The first completion decides
 * how the day counts (on time, covered by the grace save, or halved) and spends the grace save
 * when it is a late day and none was spent yet; later completions (answers sent again, the quiz
 * after the reading) keep what was decided. Returns the row as stored.
 */
export async function recordDayCompletion(input: {
  participantId: string;
  editionId: string;
  days: readonly EditionDay[];
  day: EditionDay;
  readAt: Date;
  quizAnswers?: number[];
  now: Date;
}): Promise<ProgressRow> {
  const existing = await findProgressRow(
    input.participantId,
    input.day.devotionalId,
  );
  if (existing) {
    return saveProgressRow({
      participantId: input.participantId,
      devotionalId: input.day.devotionalId,
      readAt: input.readAt,
      quizAnswers: input.quizAnswers,
      recovery: existing.recovery,
    });
  }
  const recovery = await decideRecovery(input);
  return saveProgressRow({
    participantId: input.participantId,
    devotionalId: input.day.devotionalId,
    readAt: input.readAt,
    quizAnswers: input.quizAnswers,
    recovery,
  });
}

async function decideRecovery(
  input: Parameters<typeof recordDayCompletion>[0],
): Promise<ChallengeRecoveryKind> {
  const [rows, graceRow] = await Promise.all([
    listProgressRows(input.participantId),
    findStreakGrace(input.participantId, input.editionId),
  ]);
  const dayOf = new Map(input.days.map((day) => [day.devotionalId, day.day]));
  const decision = resolveRecovery({
    day: input.day.day,
    readAt: input.readAt,
    days: input.days,
    completedDays: new Set(
      rows.flatMap((row) => dayOf.get(row.devotionalId) ?? []),
    ),
    grace: graceRow
      ? { used: true, coveredThroughDay: graceRow.coveredThroughDay }
      : NO_GRACE_USED,
  });
  if (decision.spendGraceThroughDay === null) return decision.recovery;
  // Whoever spent it first (a request racing this one) decides what it covers.
  const spent = await spendStreakGrace({
    participantId: input.participantId,
    editionId: input.editionId,
    usedAt: input.now,
    coveredThroughDay: decision.spendGraceThroughDay,
  });
  return lateDayRecovery(
    { used: true, coveredThroughDay: spent.coveredThroughDay },
    input.day.day,
  );
}
