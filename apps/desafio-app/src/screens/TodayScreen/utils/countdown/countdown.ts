const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

interface ScheduledDay {
  state: 'published' | 'next';
  publishAt: string;
}

/** When the first scheduled day is released, or `null` when no day is scheduled yet. */
export function firstReleaseAt(days: readonly ScheduledDay[]): string | null {
  const next = days
    .filter((day) => day.state === 'next')
    .map((day) => day.publishAt)
    .sort();
  return next[0] ?? null;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
}

/** Whole days, hours and minutes left until `target`; all 0 once it passed. */
export function countdownParts(target: number, now: number): CountdownParts {
  const left = Math.max(0, target - now);
  return {
    days: Math.floor(left / DAY_MS),
    hours: Math.floor((left % DAY_MS) / HOUR_MS),
    minutes: Math.floor((left % HOUR_MS) / MINUTE_MS),
  };
}
