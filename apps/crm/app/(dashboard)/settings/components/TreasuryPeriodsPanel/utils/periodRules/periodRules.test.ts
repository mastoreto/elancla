import { describe, expect, test } from "bun:test";
import type { PeriodDto, PeriodListDto } from "@ancla/contracts";
import {
  canCloseFiscalYear,
  hasCashLeft,
  isMonthInBooks,
  isMonthOver,
  periodActionOf,
  yearOptions,
} from "./periodRules";

const period = (month: number, status: PeriodDto["status"] = "open", year = 2026): PeriodDto => ({
  year,
  month,
  status,
  closedAt: null,
  closedByName: null,
  cashBalances: [],
  pendingDepositNote: null,
  reopenings: [],
});

const list = (periods: PeriodDto[], closed = false): PeriodListDto => ({
  year: 2026,
  periods,
  fiscalYearClose: closed
    ? {
        year: 2026,
        assemblyDate: "2027-02-10",
        minutesReference: "Acta 4",
        recordedAt: "2027-02-11T10:00:00.000Z",
        recordedByName: null,
      }
    : null,
});

const allMonths = (status: PeriodDto["status"]) =>
  Array.from({ length: 12 }, (_, index) => period(index + 1, status));

describe("hasCashLeft", () => {
  test("no balances or only zeros mean the cash closed at zero", () => {
    expect(hasCashLeft([])).toBe(false);
    expect(hasCashLeft([{ currency: "UYU", balance: "0.0000" }])).toBe(false);
  });

  test("any currency with a balance asks for the pending-deposit note", () => {
    expect(
      hasCashLeft([
        { currency: "UYU", balance: "0.0000" },
        { currency: "USD", balance: "12.5000" },
      ]),
    ).toBe(true);
    expect(hasCashLeft([{ currency: "UYU", balance: "-0.0100" }])).toBe(true);
  });
});

describe("month calendar", () => {
  test("a month is over only once the current day is in a later month", () => {
    expect(isMonthOver({ year: 2026, month: 11 }, "2026-12-16")).toBe(true);
    expect(isMonthOver({ year: 2026, month: 12 }, "2026-12-16")).toBe(false);
    expect(isMonthOver({ year: 2025, month: 12 }, "2026-01-01")).toBe(true);
  });

  test("months before the start date's month are outside the books", () => {
    expect(isMonthInBooks({ year: 2024, month: 1 }, "2024-01-01")).toBe(true);
    expect(isMonthInBooks({ year: 2023, month: 12 }, "2024-01-01")).toBe(false);
    expect(isMonthInBooks({ year: 2024, month: 2 }, "2024-03-15")).toBe(false);
  });
});

describe("periodActionOf", () => {
  const base = {
    today: "2026-12-16",
    startDate: "2024-01-01",
    fiscalYearClosed: false,
    mayClose: true,
    mayReopen: true,
  };

  test("an open month that ended is closed; the running one is not", () => {
    expect(periodActionOf({ ...base, period: period(11) })).toBe("close");
    expect(periodActionOf({ ...base, period: period(12) })).toBe("none");
  });

  test("a closed month is reopened by who may, unless the year is closed", () => {
    expect(periodActionOf({ ...base, period: period(3, "closed") })).toBe("reopen");
    expect(periodActionOf({ ...base, period: period(3, "closed"), mayReopen: false })).toBe("none");
    expect(periodActionOf({ ...base, period: period(3, "closed"), fiscalYearClosed: true })).toBe(
      "none",
    );
  });

  test("closing needs its own permission and a month inside the books", () => {
    expect(periodActionOf({ ...base, period: period(3), mayClose: false })).toBe("none");
    expect(periodActionOf({ ...base, period: period(3), startDate: "2026-05-01" })).toBe("none");
  });
});

describe("canCloseFiscalYear", () => {
  const context = { startDate: "2024-01-01", mayCloseYear: true };

  test("needs every month closed and the board permission", () => {
    expect(canCloseFiscalYear({ ...context, list: list(allMonths("closed")) })).toBe(true);
    expect(canCloseFiscalYear({ ...context, list: list(allMonths("open")) })).toBe(false);
    expect(
      canCloseFiscalYear({ ...context, list: list(allMonths("closed")), mayCloseYear: false }),
    ).toBe(false);
  });

  test("a year already approved is not closed again", () => {
    expect(canCloseFiscalYear({ ...context, list: list(allMonths("closed"), true) })).toBe(false);
  });

  test("in the start year only the months of the books count", () => {
    const months = allMonths("open").map((item) =>
      item.month >= 5 ? { ...item, status: "closed" as const } : item,
    );
    expect(canCloseFiscalYear({ ...context, startDate: "2026-05-01", list: list(months) })).toBe(
      true,
    );
  });
});

describe("yearOptions", () => {
  test("goes from the current year back to the start year", () => {
    expect(yearOptions("2024-01-01", "2026-12-16")).toEqual([2026, 2025, 2024]);
    expect(yearOptions("2026-03-01", "2026-12-16")).toEqual([2026]);
  });
});
