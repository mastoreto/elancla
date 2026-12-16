import { describe, expect, test } from "bun:test";
import { summarizeAchievements } from "./challengeAchievements";

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("summarizeAchievements", () => {
  test("nothing read gives nothing", () => {
    const summary = summarizeAchievements({
      readDays: [],
      latestAvailableDay: 5,
      totalDays: 31,
    });
    expect(summary).toEqual({
      currentStreak: 0,
      longestStreak: 0,
      completedWeeks: [],
      achievements: [],
      challengeCompleted: false,
    });
  });

  test("today's unread reading does not break the streak", () => {
    const summary = summarizeAchievements({
      readDays: [1, 2, 3],
      latestAvailableDay: 4,
      totalDays: 31,
    });
    expect(summary.currentStreak).toBe(3);
    expect(summary.achievements).toEqual(["first-reading", "streak-3"]);
  });

  test("a missed day resets the current streak but keeps the longest", () => {
    const summary = summarizeAchievements({
      readDays: [...range(1, 7), 9, 10],
      latestAvailableDay: 10,
      totalDays: 31,
    });
    expect(summary.currentStreak).toBe(2);
    expect(summary.longestStreak).toBe(7);
    expect(summary.completedWeeks).toEqual([1]);
    expect(summary.achievements).toContain("week-1");
    expect(summary.achievements).toContain("streak-7");
  });

  test("reading out of order and twice counts once", () => {
    const summary = summarizeAchievements({
      readDays: [3, 1, 2, 2],
      latestAvailableDay: 3,
      totalDays: 31,
    });
    expect(summary.longestStreak).toBe(3);
  });

  test("days outside the edition are ignored", () => {
    const summary = summarizeAchievements({
      readDays: [0, 40],
      latestAvailableDay: 3,
      totalDays: 31,
    });
    expect(summary.achievements).toEqual([]);
  });

  test("reading every day completes the challenge", () => {
    const summary = summarizeAchievements({
      readDays: range(1, 31),
      latestAvailableDay: 31,
      totalDays: 31,
      quizDays: [2],
    });
    expect(summary.challengeCompleted).toBe(true);
    expect(summary.completedWeeks).toEqual([1, 2, 3, 4]);
    expect(summary.achievements).toEqual([
      "first-reading",
      "streak-3",
      "streak-7",
      "streak-14",
      "week-1",
      "week-2",
      "week-3",
      "week-4",
      "first-quiz",
      "challenge-complete",
    ]);
  });

  test("an edition without days is never complete", () => {
    expect(
      summarizeAchievements({
        readDays: [],
        latestAvailableDay: 0,
        totalDays: 0,
      }).challengeCompleted,
    ).toBe(false);
  });

  test("constancy needs a finished edition and a grace save never used", () => {
    const complete = {
      readDays: range(1, 31),
      latestAvailableDay: 31,
      totalDays: 31,
    };
    const earned = (graceUsed?: boolean) =>
      summarizeAchievements({ ...complete, graceUsed }).achievements.includes(
        "constancy",
      );
    expect(earned(false)).toBe(true);
    expect(earned(true)).toBe(false);
    expect(earned(undefined)).toBe(false);
    expect(
      summarizeAchievements({
        readDays: range(1, 10),
        latestAvailableDay: 10,
        totalDays: 31,
        graceUsed: false,
      }).achievements,
    ).not.toContain("constancy");
  });
});
