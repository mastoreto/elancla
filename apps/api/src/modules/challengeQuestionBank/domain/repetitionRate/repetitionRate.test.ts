import { describe, expect, test } from "bun:test";
import { repetitionByLevel } from "./repetitionRate";

const quiz = (level: number, ...questionIds: string[]) => ({
  level,
  questionIds,
});

describe("repetitionByLevel", () => {
  test("identical quizzes share everything", () => {
    expect(repetitionByLevel([quiz(1, "a", "b"), quiz(1, "a", "b")])).toEqual([
      { level: 1, attempts: 2, rate: 1 },
    ]);
  });

  test("disjoint quizzes share nothing", () => {
    expect(
      repetitionByLevel([quiz(2, "a", "b"), quiz(2, "c", "d")])[0]?.rate,
    ).toBe(0);
  });

  test("averages the overlap over every pair", () => {
    // Pairs: (1,2) share b = 1 of 2; (1,3) share a = 1 of 2; (2,3) share nothing.
    const [level1] = repetitionByLevel([
      quiz(1, "a", "b"),
      quiz(1, "b", "c"),
      quiz(1, "a", "d"),
    ]);
    expect(level1?.rate).toBeCloseTo(2 / 3 / 2);
  });

  test("keeps levels apart and sorted, with no rate under two attempts", () => {
    const rates = repetitionByLevel([
      quiz(3, "x", "y"),
      quiz(1, "a", "b"),
      quiz(1, "a", "c"),
    ]);
    expect(rates.map((item) => item.level)).toEqual([1, 3]);
    expect(rates[1]).toEqual({ level: 3, attempts: 1, rate: null });
  });
});
