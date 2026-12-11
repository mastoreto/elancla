import {
  type ChallengeDevotionalKind,
  type ChallengeDevotionalTranslation,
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
}

export interface ScoredParticipant {
  /** The language the participant read in: their answers are graded against it. */
  locale: string;
  progress: readonly ScoredProgressRow[];
}

export interface WeekScore {
  readings: number;
  quizzes: number;
  correctAnswers: number;
  points: number;
  /** The latest `readAt` among the rows that counted; `null` when none did. */
  lastActivityAt: Date | null;
}

const isAnswerList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => Number.isInteger(item));

/**
 * A participant's score per week (1-based, the week of each content's day, even when it was
 * completed late). Progress of devotionals outside `contents` (other editions) is ignored.
 */
export function scoreParticipantWeeks(
  contents: readonly ScoredContent[],
  participant: ScoredParticipant,
  defaultLocale: string,
): Map<number, WeekScore> {
  const byId = new Map(
    contents.map((content) => [content.devotionalId, content]),
  );
  const weeks = new Map<number, WeekScore>();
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
      },
    );
    if (score.points === 0) continue;
    const week = challengeWeekOf(content.day);
    const total = weeks.get(week) ?? {
      readings: 0,
      quizzes: 0,
      correctAnswers: 0,
      points: 0,
      lastActivityAt: null,
    };
    weeks.set(week, {
      readings: total.readings + score.readings,
      quizzes: total.quizzes + score.quizzes,
      correctAnswers: total.correctAnswers + score.correctAnswers,
      points: total.points + score.points,
      lastActivityAt:
        total.lastActivityAt && total.lastActivityAt > row.readAt
          ? total.lastActivityAt
          : row.readAt,
    });
  }
  return weeks;
}
