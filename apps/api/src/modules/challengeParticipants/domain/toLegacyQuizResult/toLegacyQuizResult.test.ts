import { describe, expect, test } from "bun:test";
import { toLegacyQuizResult } from "./toLegacyQuizResult";

const questions = [
  { prompt: "p", options: ["a", "b"], correctIndex: 1 },
  { prompt: "q", options: ["a", "b"], correctIndex: 0 },
];

describe("toLegacyQuizResult", () => {
  test("grades the device's answers the way the old scoring did", () => {
    expect(toLegacyQuizResult(questions, [1, 1])).toMatchObject({
      correctCount: 1,
      leaves: 0,
      points: 10,
    });
  });

  test("a day without stored answers has no result", () => {
    expect(toLegacyQuizResult(questions, null)).toBeNull();
    expect(toLegacyQuizResult(questions, [])).toBeNull();
  });
});
