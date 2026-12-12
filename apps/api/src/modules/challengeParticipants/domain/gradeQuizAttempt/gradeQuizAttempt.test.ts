import { describe, expect, test } from "bun:test";
import {
  findInvalidAnswer,
  gradeQuizAttempt,
  parseStoredQuestions,
  type StoredQuizQuestion,
  toQuizResult,
  toServedQuestions,
} from "./gradeQuizAttempt";

const questions: StoredQuizQuestion[] = [
  {
    prompt: "¿Qué sobreabunda?",
    options: ["La gracia", "El miedo"],
    correctIndex: 0,
    explanation: "Ef 1:8",
  },
  {
    prompt: "¿Quién redime?",
    options: ["Cristo", "El esfuerzo", "El azar"],
    correctIndex: 0,
  },
];

describe("toServedQuestions", () => {
  test("never carries the answer nor the explanation", () => {
    const served = toServedQuestions(questions);
    expect(JSON.stringify(served)).not.toContain("correctIndex");
    expect(JSON.stringify(served)).not.toContain("Ef 1:8");
    expect(served[0]).toEqual({
      prompt: "¿Qué sobreabunda?",
      options: ["La gracia", "El miedo"],
    });
  });
});

describe("gradeQuizAttempt", () => {
  test("5 for answering plus 5 per hit, stored doubled", () => {
    expect(
      gradeQuizAttempt({ questions, answers: [0, 0], leaves: 0, level: 1 }),
    ).toEqual({
      correctCount: 2,
      answeredCount: 2,
      penaltyStored: 0,
      pointsStored: 30,
    });
  });

  test("each leave takes 7.5 points off", () => {
    expect(
      gradeQuizAttempt({ questions, answers: [0, 0], leaves: 1, level: 1 }),
    ).toMatchObject({ penaltyStored: 15, pointsStored: 15 });
  });

  test("the quiz never goes below zero", () => {
    expect(
      gradeQuizAttempt({ questions, answers: [1, 1], leaves: 5, level: 1 }),
    ).toMatchObject({ correctCount: 0, penaltyStored: 75, pointsStored: 0 });
  });

  test("a blank quiz scores nothing", () => {
    expect(
      gradeQuizAttempt({
        questions,
        answers: [null, null],
        leaves: 0,
        level: 1,
      }),
    ).toMatchObject({ answeredCount: 0, pointsStored: 0 });
  });

  test("a level's hits are worth its points", () => {
    expect(
      gradeQuizAttempt({ questions, answers: [0, 1], leaves: 0, level: 3 })
        .pointsStored,
    ).toBe((5 + 10) * 2);
  });
});

describe("toQuizResult", () => {
  test("reveals the answers and the explanations with the picked options", () => {
    const result = toQuizResult({
      questions,
      answers: [1, null],
      leaves: 1,
      level: 1,
    });
    expect(result).toMatchObject({
      correctCount: 0,
      total: 2,
      leaves: 1,
      penaltyPoints: 7.5,
      points: 0,
    });
    expect(result.questions[0]).toEqual({
      prompt: "¿Qué sobreabunda?",
      options: ["La gracia", "El miedo"],
      correctIndex: 0,
      explanation: "Ef 1:8",
      answer: 1,
    });
    expect(result.questions[1]?.answer).toBeNull();
  });
});

describe("findInvalidAnswer", () => {
  test("rejects a wrong length and options that do not exist", () => {
    expect(findInvalidAnswer(questions, [0])).not.toBeNull();
    expect(findInvalidAnswer(questions, [0, 3])).not.toBeNull();
    expect(findInvalidAnswer(questions, [2, 0])).not.toBeNull();
    expect(findInvalidAnswer(questions, [1, null])).toBeNull();
  });
});

describe("parseStoredQuestions", () => {
  test("drops what is not a question", () => {
    expect(parseStoredQuestions([questions[0], { prompt: 1 }, null])).toEqual([
      questions[0] as StoredQuizQuestion,
    ]);
    expect(parseStoredQuestions("x")).toEqual([]);
  });
});
