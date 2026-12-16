/** `YYYY-MM-DD`, the format of an ISO date. */
const DATE_LENGTH = 10;

/** The calendar day it is now in the organization's zone (a day never shifts through UTC). */
export function todayInTimeZone(
  timeZone: string,
  now: Date = new Date(),
): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .slice(0, DATE_LENGTH);
}

/** The latest of two `YYYY-MM-DD` days (they sort as text). */
export function laterDay(first: string, second: string): string {
  return first >= second ? first : second;
}
