const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const MS_PER_MINUTE = 60_000;

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
}

/** The days, hours and minutes left until `target` (all 0 once it passed). */
export function countdownParts(target: number, now: number): CountdownParts {
  // Rounded up: with 30 seconds left the countdown still shows a minute, not zero.
  const left = Math.max(0, Math.ceil((target - now) / MS_PER_MINUTE));
  return {
    days: Math.floor(left / MINUTES_PER_DAY),
    hours: Math.floor((left % MINUTES_PER_DAY) / MINUTES_PER_HOUR),
    minutes: left % MINUTES_PER_HOUR,
  };
}
