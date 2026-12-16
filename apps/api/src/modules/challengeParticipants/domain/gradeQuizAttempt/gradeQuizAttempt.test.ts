import { describe, expect, test } from "bun:test";
import {
  correctQuestionIds,
  findInvalidAnswer,
  findInvalidOpenAnswer,
  gradeQuizAttempt,
  parseStoredQuestions,
  type StoredQuizQuestion,
  sumCorrectPoints,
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
    const served = toServedQuestions(questions, 1);
    expect(JSON.stringify(served)).not.toContain("correctIndex");
    expect(JSON.stringify(served)).not.toContain("Ef 1:8");
    expect(served[0]).toEqual({
      kind: "choice",
      prompt: "¿Qué sobreabunda?",
      options: ["La gracia", "El miedo"],
      level: 1,
      points: 5,
    });
  });
});

describe("gradeQuizAttempt", () => {
  test("5 for answering plus 5 per hit, stored doubled", () => {
    expect(
      gradeQuizAttempt({ questions, answers: [0, 0], leaves: 0, level: 1 }),
    ).toEqual({
      correctCount: 2,
      correctPoints: 10,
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
      kind: "choice",
      level: 1,
      points: 5,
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

describe("mixed-level quizzes", () => {
  const mixed: StoredQuizQuestion[] = [
    { id: "q1", level: 1, prompt: "a", options: ["x", "y"], correctIndex: 0 },
    { id: "q2", level: 2, prompt: "b", options: ["x", "y"], correctIndex: 0 },
    { id: "q3", level: 3, prompt: "c", options: ["x", "y"], correctIndex: 0 },
  ];

  test("each hit is worth its own question's level, not the attempt's", () => {
    const graded = gradeQuizAttempt({
      questions: mixed,
      answers: [0, 1, 0],
      leaves: 0,
      level: 2,
    });
    // Hits on levels 1 and 3: 5 + 10, plus 5 for answering.
    expect(graded).toMatchObject({ correctCount: 2, correctPoints: 15 });
    expect(graded.pointsStored).toBe(40);
  });

  test("serves each question's level and worth, and counts hits by id", () => {
    expect(toServedQuestions(mixed, 2).map((q) => [q.level, q.points])).toEqual(
      [
        [1, 5],
        [2, 7],
        [3, 10],
      ],
    );
    expect(correctQuestionIds(mixed, [0, 1, 0])).toEqual(["q1", "q3"]);
    expect(correctQuestionIds(questions, [0, 0])).toEqual([]);
  });

  test("a question without a level counts at the attempt's", () => {
    expect(sumCorrectPoints(questions, [0, 0], 3)).toBe(20);
  });
});

describe("open questions", () => {
  const open: StoredQuizQuestion = {
    kind: "open",
    id: "open-1",
    level: 3,
    prompt: "¿Qué significa estar en Cristo?",
    options: [],
    correctIndex: -1,
    reference: "Haber sido escogidos y adoptados en él (Ef 1:4-5).",
  };
  const quiz = [...questions, open];
  const outcome = (
    verdict: "ALIGNED" | "PARTIAL" | "OFF" | null,
    points: number,
  ) => ({
    index: 2,
    text: "Estar unidos a Cristo y ser sus hijos",
    verdict,
    points,
    feedback: "Muy bien (Ef 1:5)",
  });

  test("is served without its reference, as an open question worth 20", () => {
    const served = toServedQuestions(quiz, 3);
    expect(served[2]).toEqual({
      kind: "open",
      prompt: open.prompt,
      options: [],
      level: 3,
      points: 20,
    });
    expect(JSON.stringify(served)).not.toContain("Ef 1:4-5");
  });

  test("a written answer in the line adds 20 to the hits, and counts as answered", () => {
    const graded = gradeQuizAttempt({
      questions: quiz,
      answers: [null, null, null],
      leaves: 0,
      level: 3,
      open: [outcome("ALIGNED", 20)],
    });
    expect(graded).toMatchObject({
      correctCount: 1,
      correctPoints: 20,
      answeredCount: 1,
      pointsStored: 50,
    });
  });

  test("a partial answer is worth 10 and is not a hit", () => {
    const graded = gradeQuizAttempt({
      questions: quiz,
      answers: [0, 0, null],
      leaves: 0,
      level: 3,
      open: [outcome("PARTIAL", 10)],
    });
    expect(graded.correctCount).toBe(2);
    expect(graded.correctPoints).toBe(2 * 10 + 10);
  });

  test("an answer waiting for review scores nothing yet but is answered", () => {
    const graded = gradeQuizAttempt({
      questions: quiz,
      answers: [null, null, null],
      leaves: 0,
      level: 3,
      open: [outcome(null, 0)],
    });
    expect(graded.correctPoints).toBe(0);
    expect(graded.answeredCount).toBe(1);
  });

  test("the result shows the feedback and never the reference", () => {
    const result = toQuizResult({
      questions: quiz,
      answers: [0, 0, null],
      leaves: 0,
      level: 3,
      open: [outcome("ALIGNED", 20)],
    });
    expect(result.questions[2]).toMatchObject({
      kind: "open",
      correctIndex: -1,
      open: {
        verdict: "ALIGNED",
        pointsEarned: 20,
        feedback: "Muy bien (Ef 1:5)",
      },
    });
    expect(JSON.stringify(result)).not.toContain("Ef 1:4-5");
  });

  test("an open question left blank shows a zero", () => {
    const result = toQuizResult({
      questions: quiz,
      answers: [0, 0, null],
      leaves: 0,
      level: 3,
    });
    expect(result.questions[2]?.open).toEqual({
      text: "",
      verdict: "OFF",
      pointsEarned: 0,
    });
  });

  test("text for a multiple-choice question is rejected, blanks are fine", () => {
    expect(findInvalidOpenAnswer(quiz, [null, null, "algo"])).toBeNull();
    expect(findInvalidOpenAnswer(quiz, ["texto", null, null])).not.toBeNull();
    expect(findInvalidOpenAnswer(quiz, ["", " ", ""])).toBeNull();
    expect(findInvalidOpenAnswer(quiz, [null, null, null, "x"])).not.toBeNull();
    expect(findInvalidOpenAnswer(quiz, undefined)).toBeNull();
  });

  test("an option picked for the open slot is rejected", () => {
    expect(findInvalidAnswer(quiz, [null, null, 0])).not.toBeNull();
  });
});
