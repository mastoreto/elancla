import { expect, test } from "bun:test";
import { achievementProgress } from "./achievementProgress";

const input = {
  readDays: new Set([1, 2, 3, 8, 9]),
  longestStreak: 3,
  quizCount: 0,
  totalDays: 40,
};

test("progress of each kind of achievement", () => {
  expect(achievementProgress("first-reading", input)).toEqual({
    current: 1,
    target: 1,
  });
  expect(achievementProgress("first-quiz", input)).toEqual({
    current: 0,
    target: 1,
  });
  expect(achievementProgress("streak-7", input)).toEqual({
    current: 3,
    target: 7,
  });
  expect(achievementProgress("week-2", input)).toEqual({
    current: 2,
    target: 7,
  });
  expect(achievementProgress("challenge-complete", input)).toEqual({
    current: 5,
    target: 40,
  });
});
