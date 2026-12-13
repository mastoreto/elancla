import { describe, expect, test } from "bun:test";
import type { ChallengeQuestionDto } from "@ancla/contracts";
import { questionFormError, toQuestionBody, toQuestionValues } from "./questionFormValues";

const stored: ChallengeQuestionDto = {
  id: "q1",
  devotionalId: crypto.randomUUID(),
  locale: "es",
  level: 1,
  prompt: "¿Quién escribe?",
  options: ["Pablo", "Pedro", "Juan"],
  correctIndex: 0,
  explanation: null,
  source: "AUTHOR",
  status: "APPROVED",
  model: null,
  timesServed: 0,
  timesCorrect: 0,
  createdAt: new Date().toISOString(),
};

describe("questionFormValues", () => {
  test("an author question without explanation opens with an empty one", () => {
    expect(toQuestionValues(stored)).toEqual({
      key: "q1",
      prompt: "¿Quién escribe?",
      options: ["Pablo", "Pedro", "Juan"],
      correctIndex: 0,
      explanation: "",
    });
  });

  test("the body is trimmed", () => {
    const body = toQuestionBody({
      ...toQuestionValues(stored),
      prompt: "  ¿Quién?  ",
      explanation: " Ef 1:1. ",
    });
    expect(body).toMatchObject({ prompt: "¿Quién?", explanation: "Ef 1:1." });
  });

  test("asks for the explanation, 3 options and different options", () => {
    const values = { ...toQuestionValues(stored), explanation: "Ef 1:1." };
    expect(questionFormError(values)).toBeUndefined();
    expect(questionFormError({ ...values, explanation: " " })).toBeDefined();
    expect(questionFormError({ ...values, options: ["Pablo", "Pedro"] })).toBeDefined();
    expect(questionFormError({ ...values, options: ["Pablo", "Pablo", "Juan"] })).toBeDefined();
  });
});
