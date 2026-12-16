import { describe, expect, test } from "bun:test";
import { laterDay, todayInTimeZone } from "./todayInTimeZone";

describe("todayInTimeZone", () => {
  const lateEveningInMontevideo = new Date("2026-12-16T01:30:00.000Z");

  test("is the calendar day in the zone, not in UTC", () => {
    expect(todayInTimeZone("America/Montevideo", lateEveningInMontevideo)).toBe(
      "2026-12-15",
    );
    expect(todayInTimeZone("UTC", lateEveningInMontevideo)).toBe("2026-12-16");
    expect(todayInTimeZone("Asia/Tokyo", lateEveningInMontevideo)).toBe(
      "2026-12-16",
    );
  });

  test("laterDay picks the later of two days", () => {
    expect(laterDay("2026-01-01", "2026-02-01")).toBe("2026-02-01");
    expect(laterDay("2026-03-01", "2026-02-01")).toBe("2026-03-01");
    expect(laterDay("2026-03-01", "2026-03-01")).toBe("2026-03-01");
  });
});
