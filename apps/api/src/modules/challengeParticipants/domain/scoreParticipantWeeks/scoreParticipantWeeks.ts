import {
  type ChallengeDevotionalKind,
  type ChallengeDevotionalTranslation,
  type ChallengeRecoveryKind,
  challengeWeekOf,
  pickQuizForLocale,
  scoreProgress,
} from "@ancla/contracts";

/** What scoring needs of a live devotional revision. */
export interface ScoredContent {
  devotionalId: string;
  day: number;
  kind: ChallengeDevotionalKind;
  translations: Readonly<Record<string, ChallengeDevotionalTranslation>>;
}

export interface ScoredProgressRow {
  devotionalId: string;
  readAt: Date;
  quizAnswers: unknown;
  /** How the day was completed; absent counts as on time. */
  recovery?: ChallengeRecoveryKind;
}

/** A server-graded quiz attempt as scoring reads it (one per participant and devotional). */
export interface ScoredAttemptRow {
  devotionalId: string;
  level: number;
  correctCount: number;
  /** What the hits are worth together; null for an attempt graded before per-question levels. */
  correctPoints: number | null;
  /** Questions answered (not left blank). */
  answeredCount: number;
  leaves: number;
  submitted: boolean;
}

export interface ScoredParticipant {
  /** The language the participant read in: their answers are graded against it. */
  locale: string;
  progress: readonly ScoredProgressRow[];
  /** Their quiz attempts: when a day has one, it decides the quiz points (plan 1.14). */
  attempts?: readonly ScoredAttemptRow[];
}

export interface WeekScore {
  readings: number;
  quizzes: number;
  correctAnswers: number;
  /** Times the participant left a graded quiz. */
  leaves: number;
  /** Days that counted half (late after the grace save was spent). */
  halvedDays: number;
  points: number;
  /** The latest `readAt` among the rows that counted; `null` when none did. */
  lastActivityAt: Date | null;
}

const isAnswerList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => Number.isInteger(item));

/** What one day read is worth, with the facts the week tally and the admin detail read. */
export interface DayScore {
  day: number;
  readAt: Date;
  readings: number;
  quizzes: number;
  correctAnswers: number;
  /** Leaves of a submitted attempt (0 when the attempt was forgiven). */
  leaves: number;
  /** The day counted half (late after the grace save was spent). */
  halved: boolean;
  points: number;
}

/**
 * A participant's score per day read (the content's day, even when it was completed late).
 * Progress of devotionals outside `contents` (other editions) is ignored. Days that earned
 * nothing are left out.
 */
export function scoreParticipantDays(
  contents: readonly ScoredContent[],
  participant: ScoredParticipant,
  defaultLocale: string,
): DayScore[] {
  const byId = new Map(
    contents.map((content) => [content.devotionalId, content]),
  );
  const attemptOf = new Map(
    (participant.attempts ?? []).map((attempt) => [
      attempt.devotionalId,
      attempt,
    ]),
  );
  const days: DayScore[] = [];
  for (const row of participant.progress) {
    const content = byId.get(row.devotionalId);
    if (!content) continue;
    const score = scoreProgress(
      {
        kind: content.kind,
        quiz: pickQuizForLocale(
          content.translations,
          participant.locale,
          defaultLocale,
        ),
      },
      {
        readAt: row.readAt,
        quizAnswers: isAnswerList(row.quizAnswers) ? row.quizAnswers : null,
        quizAttempt: attemptOf.get(row.devotionalId) ?? null,
        recovery: row.recovery,
      },
    );
    // A quiz at the floor (its leaves took every point) still counts as answered.
    if (score.points === 0 && score.quizzes === 0) continue;
    const attempt = attemptOf.get(row.devotionalId);
    days.push({
      day: content.day,
      readAt: row.readAt,
      readings: score.readings,
      quizzes: score.quizzes,
      correctAnswers: score.correctAnswers,
      leaves: attempt?.submitted ? attempt.leaves : 0,
      halved: score.halved === true,
      points: score.points,
    });
  }
  return days;
}

/** Adds the days up by week (1-based, the week of each content's day). */
export function sumDaysByWeek(
  days: readonly DayScore[],
): Map<number, WeekScore> {
  const weeks = new Map<number, WeekScore>();
  for (const day of days) {
    const week = challengeWeekOf(day.day);
    const total = weeks.get(week) ?? {
      readings: 0,
      quizzes: 0,
      correctAnswers: 0,
      leaves: 0,
      halvedDays: 0,
      points: 0,
      lastActivityAt: null,
    };
    weeks.set(week, {
      readings: total.readings + day.readings,
      quizzes: total.quizzes + day.quizzes,
      correctAnswers: total.correctAnswers + day.correctAnswers,
      leaves: total.leaves + day.leaves,
      halvedDays: total.halvedDays + (day.halved ? 1 : 0),
      points: total.points + day.points,
      lastActivityAt:
        total.lastActivityAt && total.lastActivityAt > day.readAt
          ? total.lastActivityAt
          : day.readAt,
    });
  }
  return weeks;
}

/** A participant's score per week (1-based, the week of each content's day). */
export function scoreParticipantWeeks(
  contents: readonly ScoredContent[],
  participant: ScoredParticipant,
  defaultLocale: string,
): Map<number, WeekScore> {
  return sumDaysByWeek(
    scoreParticipantDays(contents, participant, defaultLocale),
  );
}
