import { expect, test } from "bun:test";
import { quizStats } from "./quizStats";

test("right answers are the points readings and quizzes leave over", () => {
  const stats = quizStats({
    entries: [
      { day: 1, quizAnswers: null },
      { day: 2, quizAnswers: [0, 1, 2] },
    ],
    articleDays: new Set([1]),
    // 10 (reading) + 5 (quiz) + 2 × 5 (right answers)
    totalPoints: 25,
  });
  expect(stats).toEqual({ quizzes: 1, answered: 3, right: 2 });
});

test("stays within the answered questions when points do not add up", () => {
  const stats = quizStats({
    entries: [{ day: 2, quizAnswers: [0] }],
    articleDays: new Set(),
    totalPoints: 999,
  });
  expect(stats.right).toBe(1);
  expect(
    quizStats({ entries: [], articleDays: new Set(), totalPoints: 0 }).right,
  ).toBe(0);
});
