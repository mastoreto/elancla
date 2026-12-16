import { MONTHS_IN_YEAR } from "@ancla/contracts";

const DAY_LENGTH = "2024-01-01".length;
const YEAR_LENGTH = 4;
const MONTH_START = 5;
const MONTH_END = 7;

export interface YearMonth {
  year: number;
  month: number;
}

/** The year and month of a `YYYY-MM-DD` day. */
export function monthOfDay(day: string): YearMonth {
  return {
    year: Number(day.slice(0, YEAR_LENGTH)),
    month: Number(day.slice(MONTH_START, MONTH_END)),
  };
}

/** `YYYY-MM-DD` of the last day of a month (leap years included). */
export function lastDayOfMonth({ year, month }: YearMonth): string {
  // Day 0 of the next month is the last day of this one.
  const date = new Date(Date.UTC(year, month, 0));
  return date.toISOString().slice(0, DAY_LENGTH);
}

/**
 * The months of `year` that need a close before the assembly can approve the year. The books start
 * on `startDate`, so the months before it do not exist; a year before the start has none.
 */
export function monthsRequiredToCloseYear(
  year: number,
  startDate: string,
): number[] {
  const start = monthOfDay(startDate);
  if (year < start.year) return [];
  const first = year === start.year ? start.month : 1;
  return Array.from(
    { length: MONTHS_IN_YEAR - first + 1 },
    (_, index) => first + index,
  );
}

/**
 * The newest day that may be erased: today minus the retention years. A 29 February falls back to
 * the 28th so the cutoff is never a day later than the law allows.
 */
export function retentionCutoff(today: string, retentionYears: number): string {
  const year = Number(today.slice(0, YEAR_LENGTH)) - retentionYears;
  const monthAndDay = today.slice(YEAR_LENGTH + 1);
  const isMissingLeapDay =
    monthAndDay === "02-29" &&
    new Date(Date.UTC(year, 1, 29)).getUTCMonth() !== 1;
  return `${String(year).padStart(YEAR_LENGTH, "0")}-${isMissingLeapDay ? "02-28" : monthAndDay}`;
}
