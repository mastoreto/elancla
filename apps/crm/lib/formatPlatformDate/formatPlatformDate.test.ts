import { describe, expect, test } from "bun:test";
import { formatPlatformDate } from "./formatPlatformDate";

describe("formatPlatformDate", () => {
  test("shows day, month and year", () => {
    expect(formatPlatformDate("2026-11-16T15:00:00.000Z")).toBe("16 nov 2026");
    expect(formatPlatformDate("2026-01-05T00:00:00.000Z")).toBe("5 ene 2026");
  });

  test("no date is a dash", () => {
    expect(formatPlatformDate(null)).toBe("—");
  });
});
