import { describe, expect, test } from "bun:test";
import {
  CORRECT_ANSWER_POINTS,
  pickQuizForLocale,
  QUIZ_POINTS,
  READING_POINTS,
  scoreProgress,
} from "./challengeScore";

const quiz = [{ correctIndex: 1 }, { correctIndex: 0 }];
const readAt = "2027-01-02T10:00:00.000Z";

describe("scoreProgress", () => {
  test("an unread day scores nothing", () => {
    expect(
      scoreProgress(
        { kind: "article", quiz },
        { readAt: null, quizAnswers: null },
      ).points,
    ).toBe(0);
  });

  test("a read article without quiz answers scores the reading", () => {
    expect(
      scoreProgress({ kind: "article", quiz }, { readAt, quizAnswers: null }),
    ).toEqual({ readings: 1, quizzes: 0, correctAnswers: 0, points: 10 });
  });

  test("an article with every answer right adds the quiz and the hits", () => {
    const score = scoreProgress(
      { kind: "article", quiz },
      { readAt, quizAnswers: [1, 0] },
    );
    expect(score.points).toBe(
      READING_POINTS + QUIZ_POINTS + 2 * CORRECT_ANSWER_POINTS,
    );
    expect(score).toMatchObject({ readings: 1, quizzes: 1, correctAnswers: 2 });
  });

  test("wrong answers still count as an answered quiz", () => {
    expect(
      scoreProgress({ kind: "article", quiz }, { readAt, quizAnswers: [0, 1] })
        .points,
    ).toBe(READING_POINTS + QUIZ_POINTS);
  });

  test("a stand-alone quiz has no reading points", () => {
    expect(
      scoreProgress({ kind: "quiz", quiz }, { readAt, quizAnswers: [1, 1] }),
    ).toEqual({
      readings: 0,
      quizzes: 1,
      correctAnswers: 1,
      points: QUIZ_POINTS + CORRECT_ANSWER_POINTS,
    });
  });

  test("a stand-alone quiz row without answers scores nothing", () => {
    expect(
      scoreProgress({ kind: "quiz", quiz }, { readAt, quizAnswers: [] }).points,
    ).toBe(0);
  });

  test("answers beyond the questions are ignored and a missing quiz scores only the reading", () => {
    expect(
      scoreProgress(
        { kind: "article", quiz: [{ correctIndex: 0 }] },
        { readAt, quizAnswers: [0, 0, 0] },
      ).correctAnswers,
    ).toBe(1);
    expect(
      scoreProgress(
        { kind: "article", quiz: undefined },
        { readAt, quizAnswers: [0] },
      ).points,
    ).toBe(READING_POINTS);
  });
});

describe("pickQuizForLocale", () => {
  const translation = (index: number) => ({
    title: "t",
    slug: "t",
    quiz: [{ prompt: "p", options: ["a", "b"], correctIndex: index }],
  });
  const translations = { es: translation(0), en: translation(1) };

  test("uses the answers' language, then the primary one", () => {
    expect(pickQuizForLocale(translations, "en", "es")?.[0]?.correctIndex).toBe(
      1,
    );
    expect(pickQuizForLocale(translations, "pt", "es")?.[0]?.correctIndex).toBe(
      0,
    );
  });
});
