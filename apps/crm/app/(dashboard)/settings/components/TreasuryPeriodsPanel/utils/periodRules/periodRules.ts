import { MONTHS_IN_YEAR, type PeriodDto, type PeriodListDto } from "@ancla/contracts";
import { toScaled } from "@/lib/treasury/scaledMoney";

interface MonthRef {
  year: number;
  month: number;
}

/** The month of an ISO date (`YYYY-MM-DD`). */
function monthOf(isoDate: string): MonthRef {
  const [year = "0", month = "0"] = isoDate.split("-");
  return { year: Number(year), month: Number(month) };
}

/** Negative before `right`, zero when the same month, positive after. */
function compareMonths(left: MonthRef, right: MonthRef): number {
  return left.year * MONTHS_IN_YEAR + left.month - (right.year * MONTHS_IN_YEAR + right.month);
}

/** Any currency whose cash does not end at zero: the close then asks for the pending deposit. */
export function hasCashLeft(balances: PeriodDto["cashBalances"]): boolean {
  return balances.some((entry) => toScaled(entry.balance) !== 0n);
}

/** A month is over once the treasury's current day is in a later one. */
export function isMonthOver(period: MonthRef, today: string): boolean {
  return compareMonths(period, monthOf(today)) < 0;
}

/** The books start on the start date: the months before its month have nothing to close. */
export function isMonthInBooks(period: MonthRef, startDate: string): boolean {
  return compareMonths(period, monthOf(startDate)) >= 0;
}

export type PeriodAction = "close" | "reopen" | "none";

interface PeriodActionContext {
  period: PeriodDto;
  today: string;
  startDate: string;
  /** The assembly closed the year: none of its months opens again. */
  fiscalYearClosed: boolean;
  mayClose: boolean;
  mayReopen: boolean;
}

/** What the person may do with a month: close it once over, reopen it unless the year is closed. */
export function periodActionOf({
  period,
  today,
  startDate,
  fiscalYearClosed,
  mayClose,
  mayReopen,
}: PeriodActionContext): PeriodAction {
  if (fiscalYearClosed) return "none";
  if (period.status === "closed") return mayReopen ? "reopen" : "none";
  const closable = isMonthInBooks(period, startDate) && isMonthOver(period, today);
  return closable && mayClose ? "close" : "none";
}

interface FiscalYearContext {
  list: PeriodListDto;
  startDate: string;
  mayCloseYear: boolean;
}

/** The year can be approved once every month of its books is closed (D-69). */
export function canCloseFiscalYear({ list, startDate, mayCloseYear }: FiscalYearContext): boolean {
  if (!mayCloseYear || list.fiscalYearClose !== null) return false;
  const months = list.periods.filter((period) => isMonthInBooks(period, startDate));
  return months.length > 0 && months.every((period) => period.status === "closed");
}

/** The years a person can browse: from the start date's up to the current one, newest first. */
export function yearOptions(startDate: string, today: string): number[] {
  const first = monthOf(startDate).year;
  const last = monthOf(today).year;
  const years: number[] = [];
  for (let year = last; year >= first; year -= 1) years.push(year);
  return years;
}
