import {
  NO_GRACE_USED,
  type ParticipantProgressDto,
  type StreakGrace,
} from "@ancla/contracts";
import {
  findStreakGrace,
  listProgressRows,
  listScoredAttempts,
} from "../../data";
import { scoreParticipantWeeks } from "../../domain";
import { loadEditionDays } from "../loadEditionDays";

const isAnswerList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => Number.isInteger(item));

/** The days read in the shown edition (the active one, else the last that ran); others are not listed. */
export async function getParticipantProgress(input: {
  organizationId: string;
  participantId: string;
  /** The participant's language: their quiz answers are graded in it. */
  locale: string;
  now: Date;
}): Promise<ParticipantProgressDto> {
  const [{ edition, days, defaultLocale }, rows, attempts] = await Promise.all([
    // Between editions it is the last one that ran: the site shows how the person did in it.
    loadEditionDays(input.organizationId, input.now, { includeArchived: true }),
    listProgressRows(input.participantId),
    listScoredAttempts(input.participantId),
  ]);
  const grace = await loadGrace(input.participantId, edition?.id);
  const dayOf = new Map(days.map((day) => [day.devotionalId, day.day]));
  const attemptOf = new Map(
    attempts.map((attempt) => [attempt.devotionalId, attempt]),
  );
  const entries = rows.flatMap((row) => {
    const day = dayOf.get(row.devotionalId);
    if (day === undefined) return [];
    const quizAnswers = isAnswerList(row.quizAnswers) ? row.quizAnswers : null;
    const attempt = attemptOf.get(row.devotionalId);
    return [
      {
        day,
        readAt: row.readAt.toISOString(),
        quizAnswers,
        // A server-graded attempt, once it has an answer, is the day's quiz; else the old answers.
        quizAnswered: attempt
          ? attempt.submitted && attempt.answeredCount > 0
          : quizAnswers !== null,
        recovery: row.recovery,
      },
    ];
  });
  const weeks = scoreParticipantWeeks(
    days.map((day) => day.scored),
    { locale: input.locale, progress: rows, attempts },
    defaultLocale,
  );
  return {
    points: {
      total: [...weeks.values()].reduce((sum, week) => sum + week.points, 0),
      byWeek: Object.fromEntries(
        [...weeks].map(([week, score]) => [String(week), score.points]),
      ),
    },
    year: edition?.year ?? null,
    entries: entries.sort((a, b) => a.day - b.day),
    grace,
  };
}

async function loadGrace(
  participantId: string,
  editionId: string | undefined,
): Promise<StreakGrace> {
  if (!editionId) return NO_GRACE_USED;
  const row = await findStreakGrace(participantId, editionId);
  return row
    ? { used: true, coveredThroughDay: row.coveredThroughDay }
    : NO_GRACE_USED;
}
