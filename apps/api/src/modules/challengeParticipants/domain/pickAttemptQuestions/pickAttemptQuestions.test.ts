import { describe, expect, test } from "bun:test";
import { pickAttemptQuestions } from "./pickAttemptQuestions";

const quiz = (prompt: string) => [
  { prompt, options: ["a", "b"], correctIndex: 1, explanation: "why" },
  { prompt: `${prompt}2`, options: ["a", "b"], correctIndex: 0 },
];
const translations = {
  es: { title: "t", slug: "t", quiz: quiz("es") },
  en: { title: "t", slug: "t-en" },
};

describe("pickAttemptQuestions", () => {
  test("serves the participant's language when it has the quiz", () => {
    const picked = pickAttemptQuestions(translations, "es", "es");
    expect(picked?.locale).toBe("es");
    expect(picked?.questions[0]).toEqual({
      prompt: "es",
      options: ["a", "b"],
      correctIndex: 1,
      explanation: "why",
    });
    expect(picked?.questions[1]).not.toHaveProperty("explanation");
  });

  test("falls back to the church's language", () => {
    expect(pickAttemptQuestions(translations, "en", "es")?.locale).toBe("es");
  });

  test("a day without quiz gives nothing", () => {
    expect(
      pickAttemptQuestions({ es: { title: "t", slug: "t" } }, "es", "es"),
    ).toBeNull();
  });
});
