import { describe, expect, test } from "bun:test";
import {
  calendarDateIn,
  fromCalendarDate,
  toCalendarDate,
} from "./calendarDates";

describe("calendar dates", () => {
  test("round-trips a day without shifting it", () => {
    expect(toCalendarDate(fromCalendarDate("2025-01-13"))).toBe("2025-01-13");
  });

  test("reads the date on the wall clock of the church", () => {
    const instant = new Date("2025-01-13T01:00:00Z");
    expect(calendarDateIn("America/Montevideo", instant)).toBe("2025-01-12");
    expect(calendarDateIn("UTC", instant)).toBe("2025-01-13");
  });
});
