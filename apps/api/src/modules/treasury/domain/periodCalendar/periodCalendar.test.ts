import { describe, expect, test } from "bun:test";
import {
  lastDayOfMonth,
  monthOfDay,
  monthsRequiredToCloseYear,
  retentionCutoff,
} from "./periodCalendar";

describe("periodCalendar", () => {
  test("monthOfDay reads the year and the month", () => {
    expect(monthOfDay("2026-03-10")).toEqual({ year: 2026, month: 3 });
  });

  test("lastDayOfMonth knows month lengths and leap years", () => {
    expect(lastDayOfMonth({ year: 2025, month: 1 })).toBe("2025-01-31");
    expect(lastDayOfMonth({ year: 2025, month: 2 })).toBe("2025-02-28");
    expect(lastDayOfMonth({ year: 2024, month: 2 })).toBe("2024-02-29");
    expect(lastDayOfMonth({ year: 2025, month: 12 })).toBe("2025-12-31");
  });

  test("a year needs all twelve months, except the year the books start in", () => {
    expect(monthsRequiredToCloseYear(2025, "2024-01-01")).toHaveLength(12);
    expect(monthsRequiredToCloseYear(2024, "2024-01-01")).toHaveLength(12);
    expect(monthsRequiredToCloseYear(2024, "2024-09-15")).toEqual([
      9, 10, 11, 12,
    ]);
    expect(monthsRequiredToCloseYear(2023, "2024-01-01")).toEqual([]);
  });

  test("the retention cutoff is today minus the years", () => {
    expect(retentionCutoff("2026-12-16", 5)).toBe("2021-12-16");
    expect(retentionCutoff("2026-12-16", 7)).toBe("2019-12-16");
  });

  test("a 29 February falls back to the 28th when the cutoff year is not leap", () => {
    expect(retentionCutoff("2028-02-29", 5)).toBe("2023-02-28");
    expect(retentionCutoff("2028-02-29", 4)).toBe("2024-02-29");
  });
});
