import { describe, expect, test } from "bun:test";
import { devotionalQuiz, devotionalQuizQuestion } from "./devotionalQuiz";

const question = {
  prompt: "¿Qué creó Dios el primer día?",
  options: ["La luz", "El mar"],
  correctIndex: 0,
};

describe("devotionalQuiz", () => {
  test("accepts a valid question", () => {
    expect(devotionalQuizQuestion.safeParse(question).success).toBe(true);
  });

  test("rejects a correct answer outside the options", () => {
    expect(
      devotionalQuizQuestion.safeParse({ ...question, correctIndex: 2 })
        .success,
    ).toBe(false);
  });

  test("needs between two and four questions", () => {
    expect(devotionalQuiz.safeParse([question]).success).toBe(false);
    expect(devotionalQuiz.safeParse([question, question]).success).toBe(true);
    expect(devotionalQuiz.safeParse(Array(5).fill(question)).success).toBe(
      false,
    );
  });
});
