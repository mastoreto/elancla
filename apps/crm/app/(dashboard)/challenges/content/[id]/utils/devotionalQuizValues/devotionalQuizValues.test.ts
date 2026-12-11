import { describe, expect, test } from "bun:test";
import type { QuizQuestionValues } from "../../types";
import { emptyQuizQuestion, quizError, toQuizInput, toQuizValues } from "./devotionalQuizValues";

function question(prompt: string, options: string[], correctIndex = 0): QuizQuestionValues {
  return { ...emptyQuizQuestion(), prompt, options, correctIndex };
}

const COMPLETE = [
  question("¿Quién escribió Efesios?", ["Pablo", "Pedro"]),
  question("¿A quién?", ["A los efesios ", "A los romanos"], 0),
];

describe("quizError", () => {
  test("no quiz is fine", () => {
    expect(quizError([])).toBeUndefined();
  });

  test("a complete quiz of 2 questions is fine", () => {
    expect(quizError(COMPLETE)).toBeUndefined();
  });

  test("a single question is not enough", () => {
    expect(quizError([COMPLETE[0] as QuizQuestionValues])).toContain("entre 2 y 4");
  });

  test("an empty option or prompt has to be filled", () => {
    expect(quizError([...COMPLETE.slice(0, 1), question("¿Y?", ["Sí", " "])])).toContain(
      "Completa",
    );
  });
});

describe("toQuizInput / toQuizValues", () => {
  test("trims the texts, drops an empty explanation and goes back unchanged", () => {
    const input = toQuizInput(COMPLETE);
    expect(input[1]).toEqual({
      prompt: "¿A quién?",
      options: ["A los efesios", "A los romanos"],
      correctIndex: 0,
    });
    expect(toQuizInput(toQuizValues(input))).toEqual(input);
  });
});
