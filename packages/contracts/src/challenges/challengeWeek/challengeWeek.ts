import { CHALLENGE_DAYS_PER_WEEK } from "../challengeConstants";

/** The challenge week (1-based) a day belongs to: days 1-7 are week 1, 8-14 week 2, and so on. */
export function challengeWeekOf(day: number): number {
  return Math.ceil(day / CHALLENGE_DAYS_PER_WEEK);
}

/** How many weeks an edition with days up to `lastDay` spans (the last one may be partial). */
export function challengeWeeksIn(lastDay: number): number {
  return lastDay > 0 ? challengeWeekOf(lastDay) : 0;
}
