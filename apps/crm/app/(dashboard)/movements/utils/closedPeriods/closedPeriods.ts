import type { PeriodListDto } from "@ancla/contracts";

const YEAR_KEY_LENGTH = "YYYY".length;
const MONTH_KEY_LENGTH = "YYYY-MM".length;

/**
 * Which months can no longer be written to. Plain arrays so it crosses from the server page to the
 * client components; the API stays the one that refuses the write (409 `period_closed`).
 */
export interface ClosedPeriods {
  /** Closed months as `YYYY-MM`. */
  months: readonly string[];
  /** Years the assembly closed: every date in them is locked. */
  years: readonly number[];
}

export const NO_CLOSED_PERIODS: ClosedPeriods = { months: [], years: [] };

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** The closed months and years of the lists the API gave, one per year. */
export function toClosedPeriods(lists: readonly PeriodListDto[]): ClosedPeriods {
  const months = lists.flatMap((list) =>
    list.periods
      .filter((period) => period.status === "closed")
      .map((period) => monthKey(period.year, period.month)),
  );
  const years = lists.filter((list) => list.fiscalYearClose !== null).map((list) => list.year);
  return { months, years };
}

/** Whether an entry dated `operationDate` (`YYYY-MM-DD`) sits in a closed month or year. */
export function isInClosedPeriod(closed: ClosedPeriods, operationDate: string): boolean {
  const year = Number(operationDate.slice(0, YEAR_KEY_LENGTH));
  return (
    closed.years.includes(year) || closed.months.includes(operationDate.slice(0, MONTH_KEY_LENGTH))
  );
}

/** The distinct years of some dates (`YYYY-MM-DD`): the lists of periods the screen needs. */
export function yearsOfDates(dates: readonly string[]): number[] {
  return [...new Set(dates.map((date) => Number(date.slice(0, YEAR_KEY_LENGTH))))].filter(
    Number.isInteger,
  );
}
