import { expect, test } from "bun:test";
import { quizStats } from "./quizStats";

test("counts answered quizzes and read articles", () => {
  const stats = quizStats({
    entries: [
      { day: 1, quizAnswered: false },
      { day: 2, quizAnswered: true },
      { day: 3, quizAnswered: false },
    ],
    articleDays: new Set([1, 3]),
  });
  expect(stats).toEqual({ quizzes: 1, readings: 2 });
});

test("an empty progress counts nothing", () => {
  expect(quizStats({ entries: [], articleDays: new Set() })).toEqual({
    quizzes: 0,
    readings: 0,
  });
});
