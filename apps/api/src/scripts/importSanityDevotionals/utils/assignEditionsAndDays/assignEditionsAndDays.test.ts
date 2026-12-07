import { describe, expect, test } from "bun:test";
import { assignEditionsAndDays } from "./assignEditionsAndDays";

const TZ = "America/Montevideo";

describe("assignEditionsAndDays", () => {
  test("numbers the days of each year in date order and derives the edition", () => {
    const { editions, days } = assignEditionsAndDays(
      [
        {
          id: "b",
          date: "2025-01-20T22:00:00.000Z",
          passage: { book: "Eph", chapter: 1 },
        },
        {
          id: "a",
          date: "2025-01-20T21:00:00.000Z",
          passage: { book: "Eph", chapter: 1 },
        },
        {
          id: "c",
          date: "2025-01-22T16:00:00.000Z",
          passage: { book: "Eph", chapter: 6, verseFrom: 10 },
        },
        { id: "z", date: "2026-01-14T12:00:00.000Z", passage: null },
      ],
      TZ,
    );
    expect([...days]).toEqual([
      ["a", { year: 2025, day: 1 }],
      ["b", { year: 2025, day: 2 }],
      ["c", { year: 2025, day: 3 }],
      ["z", { year: 2026, day: 1 }],
    ]);
    expect(editions[0]).toEqual({
      year: 2025,
      startsOn: "2025-01-20",
      endsOn: "2025-01-22",
      readings: [
        {
          passage: { book: "Eph", chapter: 1, chapterTo: 6 },
          startsOn: "2025-01-20",
          endsOn: "2025-01-22",
        },
      ],
    });
    expect(editions[1]?.readings).toEqual([]);
  });

  test("uses the church's wall clock for the year", () => {
    // 02:00 UTC on New Year's Day is still the 31st of December in Montevideo.
    const { days } = assignEditionsAndDays(
      [{ id: "x", date: "2026-01-01T02:00:00.000Z", passage: null }],
      TZ,
    );
    expect(days.get("x")?.year).toBe(2025);
  });
});
