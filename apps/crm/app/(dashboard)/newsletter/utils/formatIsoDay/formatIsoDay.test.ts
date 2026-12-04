import { describe, expect, test } from "bun:test";
import { formatIsoDay } from "./formatIsoDay";

describe("formatIsoDay", () => {
  test("keeps only the day of a date-time", () => {
    expect(formatIsoDay("2026-12-03T10:00:00.000Z")).toBe("3 dic");
  });
});
