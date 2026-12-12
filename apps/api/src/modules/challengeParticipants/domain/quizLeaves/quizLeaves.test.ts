import { describe, expect, test } from "bun:test";
import { addQuizLeave, QUIZ_MAX_LEAVES } from "./quizLeaves";

const at = (ms: number) => new Date(1_800_000_000_000 + ms);

describe("addQuizLeave", () => {
  test("the first leave is added", () => {
    expect(addQuizLeave([], at(0))).toEqual([at(0)]);
  });

  test("a leave less than a second after the previous one is the same absence", () => {
    expect(addQuizLeave([at(0)], at(999))).toBeNull();
    expect(addQuizLeave([at(0)], at(1000))).toEqual([at(0), at(1000)]);
  });

  test("stops storing past the cap", () => {
    const full = Array.from({ length: QUIZ_MAX_LEAVES }, (_, i) =>
      at(i * 5000),
    );
    expect(addQuizLeave(full, at(QUIZ_MAX_LEAVES * 5000))).toBeNull();
  });
});
