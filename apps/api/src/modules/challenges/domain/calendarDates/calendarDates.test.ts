import { describe, expect, test } from "bun:test";
import { fromCalendarDate, toCalendarDate } from "./calendarDates";

describe("calendar dates", () => {
  test("round-trips a day without shifting it", () => {
    expect(toCalendarDate(fromCalendarDate("2025-01-13"))).toBe("2025-01-13");
  });
});
