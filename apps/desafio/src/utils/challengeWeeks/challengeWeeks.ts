import type { ChallengeDays } from '../challengeDays';

const DAYS_PER_WEEK = 7;

export interface ChallengeWeeks {
  /** How many weeks the edition spans (the last one may be partial). */
  total: number;
  /** The week of the last published day; `null` before the first one. */
  current: number | null;
}

/** The weeks of the ranking's selector (the same `ceil(day / 7)` the API scores with). */
export function challengeWeeks(days: ChallengeDays): ChallengeWeeks {
  return {
    total: Math.ceil(days.totalDays / DAYS_PER_WEEK),
    current:
      days.latestAvailableDay > 0
        ? Math.ceil(days.latestAvailableDay / DAYS_PER_WEEK)
        : null,
  };
}
