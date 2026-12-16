import type { ParticipantProgressDto } from '@ancla/contracts';
import {
  type AchievementSummary,
  summarizeAchievements,
} from '@ancla/contracts/challenges/challengeAchievements';
import {
  NO_GRACE_USED,
  releasesDayByDay,
  type StreakGrace,
} from '@ancla/contracts/challenges/streakGrace';
import { type ChallengeDays, challengeDays } from '../challengeDays';

interface DaySummary {
  day: number;
  state: 'published' | 'next';
  /** When the day comes out; the days of an edition that opens all at once share it. */
  publishAt?: string;
}

export interface EditionProgress {
  days: ChallengeDays;
  /** The day to read today (`days.latestAvailableDay`), so the standing feeds `dayStatus`. */
  latestAvailableDay: number;
  entries: ParticipantProgressDto['entries'];
  readDays: ReadonlySet<number>;
  quizDays: number[];
  summary: AchievementSummary;
  points: number;
  /** The grace save (unspent before any progress). */
  grace: StreakGrace;
  /** Days completed late at half points. */
  halvedDays: number;
  /** Days come out one by one, so a day can be late and the grace save applies. */
  dailyRelease: boolean;
}

/** The participant's standing in the edition: what every progress view starts from. */
export function editionProgress(
  devotionals: readonly DaySummary[],
  progress: ParticipantProgressDto | null
): EditionProgress {
  const days = challengeDays(devotionals);
  const entries = progress?.entries ?? [];
  const quizDays = entries
    .filter((entry) => entry.quizAnswered)
    .map((entry) => entry.day);
  const readDays = new Set(entries.map((entry) => entry.day));
  const summary = summarizeAchievements({
    readDays: [...readDays],
    latestAvailableDay: days.latestAvailableDay,
    totalDays: days.totalDays,
    quizDays,
    // Unknown without progress: constancy is only earned when the grace is known to be unspent.
    graceUsed: progress ? progress.grace.used : undefined,
  });
  return {
    days,
    latestAvailableDay: days.latestAvailableDay,
    entries,
    readDays,
    quizDays,
    summary,
    points: progress?.points.total ?? 0,
    grace: progress?.grace ?? NO_GRACE_USED,
    halvedDays: entries.filter((entry) => entry.recovery === 'halved').length,
    dailyRelease: releasesDayByDay(
      devotionals.flatMap((item) => item.publishAt ?? [])
    ),
  };
}
