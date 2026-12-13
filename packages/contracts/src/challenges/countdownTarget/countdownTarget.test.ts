import { describe, expect, test } from "bun:test";
import { countdownTarget, zonedMidnight } from "./countdownTarget";

const MONTEVIDEO = "America/Montevideo";

describe("zonedMidnight", () => {
  test("starts the day on the church clock", () => {
    expect(zonedMidnight("2027-01-18", MONTEVIDEO).toISOString()).toBe(
      "2027-01-18T03:00:00.000Z",
    );
    expect(zonedMidnight("2027-01-18", "UTC").toISOString()).toBe(
      "2027-01-18T00:00:00.000Z",
    );
  });

  test("follows daylight saving time", () => {
    expect(zonedMidnight("2027-07-01", "Europe/Madrid").toISOString()).toBe(
      "2027-06-30T22:00:00.000Z",
    );
    expect(zonedMidnight("2027-01-15", "Europe/Madrid").toISOString()).toBe(
      "2027-01-14T23:00:00.000Z",
    );
  });
});

describe("countdownTarget", () => {
  test("the earliest scheduled release", () => {
    const target = countdownTarget({
      devotionals: [
        { state: "next", publishAt: "2027-01-19T09:00:00.000Z" },
        { state: "next", publishAt: "2027-01-18T09:00:00.000Z" },
        { state: "published", publishAt: "2026-01-01T09:00:00.000Z" },
      ],
      startsOn: "2027-01-10",
      timezone: MONTEVIDEO,
    });
    expect(target.toISOString()).toBe("2027-01-18T09:00:00.000Z");
  });

  test("the first day at midnight when nothing is scheduled", () => {
    const target = countdownTarget({
      devotionals: [],
      startsOn: "2027-01-18",
      timezone: MONTEVIDEO,
    });
    expect(target.toISOString()).toBe("2027-01-18T03:00:00.000Z");
  });
});
