import { describe, expect, test } from "bun:test";
import { monthLabel, monthName } from "./monthLabel";

describe("monthLabel", () => {
  test("names the month in Spanish with its year", () => {
    expect(monthName(1)).toBe("Enero");
    expect(monthLabel(2026, 12)).toBe("Diciembre 2026");
  });
});
