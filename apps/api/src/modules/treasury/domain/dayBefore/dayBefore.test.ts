import { describe, expect, test } from "bun:test";
import { dayBefore, daysBetween } from "./dayBefore";

describe("dayBefore", () => {
  test("crosses month and year boundaries and leap days", () => {
    expect(dayBefore("2026-03-01")).toBe("2026-02-28");
    expect(dayBefore("2024-03-01")).toBe("2024-02-29");
    expect(dayBefore("2026-01-01")).toBe("2025-12-31");
  });
});

describe("daysBetween", () => {
  test("counts whole days, forwards and backwards", () => {
    expect(daysBetween("2026-12-01", "2026-12-16")).toBe(15);
    expect(daysBetween("2026-12-16", "2026-12-16")).toBe(0);
    expect(daysBetween("2026-12-16", "2026-12-15")).toBe(-1);
  });
});
