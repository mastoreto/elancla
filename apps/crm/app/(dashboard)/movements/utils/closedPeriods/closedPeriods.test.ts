import { describe, expect, test } from "bun:test";
import type { PeriodDto, PeriodListDto } from "@ancla/contracts";
import {
  isInClosedPeriod,
  NO_CLOSED_PERIODS,
  toClosedPeriods,
  yearsOfDates,
} from "./closedPeriods";

const period = (year: number, month: number, status: PeriodDto["status"]): PeriodDto => ({
  year,
  month,
  status,
  closedAt: null,
  closedByName: null,
  cashBalances: [],
  pendingDepositNote: null,
  reopenings: [],
});

const list = (year: number, closedMonths: number[], fiscalYearClosed = false): PeriodListDto => ({
  year,
  periods: Array.from({ length: 12 }, (_, index) =>
    period(year, index + 1, closedMonths.includes(index + 1) ? "closed" : "open"),
  ),
  fiscalYearClose: fiscalYearClosed
    ? {
        year,
        assemblyDate: `${year + 1}-02-10`,
        minutesReference: "Acta 4",
        recordedAt: `${year + 1}-02-11T10:00:00.000Z`,
        recordedByName: null,
      }
    : null,
});

describe("closed periods", () => {
  test("an entry is locked when its month is closed, not its neighbours", () => {
    const closed = toClosedPeriods([list(2026, [3])]);
    expect(isInClosedPeriod(closed, "2026-03-01")).toBe(true);
    expect(isInClosedPeriod(closed, "2026-03-31")).toBe(true);
    expect(isInClosedPeriod(closed, "2026-02-28")).toBe(false);
    expect(isInClosedPeriod(closed, "2026-04-01")).toBe(false);
  });

  test("the same month of another year stays open", () => {
    const closed = toClosedPeriods([list(2025, [3]), list(2026, [])]);
    expect(isInClosedPeriod(closed, "2025-03-10")).toBe(true);
    expect(isInClosedPeriod(closed, "2026-03-10")).toBe(false);
  });

  test("a year the assembly closed locks every date of it", () => {
    const closed = toClosedPeriods([list(2025, [], true)]);
    expect(isInClosedPeriod(closed, "2025-07-04")).toBe(true);
    expect(isInClosedPeriod(closed, "2026-01-02")).toBe(false);
  });

  test("with nothing loaded nothing is locked", () => {
    expect(isInClosedPeriod(NO_CLOSED_PERIODS, "2026-03-01")).toBe(false);
  });
});

describe("yearsOfDates", () => {
  test("lists each year once", () => {
    expect(yearsOfDates(["2026-01-02", "2025-12-31", "2026-05-05"])).toEqual([2026, 2025]);
  });
});
