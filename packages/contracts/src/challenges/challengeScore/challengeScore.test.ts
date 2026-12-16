import { describe, expect, test } from "bun:test";
import {
  CORRECT_ANSWER_POINTS,
  correctAnswerPoints,
  fromStoredPoints,
  halvePoints,
  pickQuizForLocale,
  QUIZ_LEAVE_PENALTY,
  QUIZ_POINTS,
  READING_POINTS,
  type ScoredQuizAttempt,
  scoreProgress,
  scoreQuizAttempt,
  toStoredPoints,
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
    ).toEqual({
      readings: 1,
      quizzes: 0,
      correctAnswers: 0,
      points: 10,
      halved: false,
    });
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
      halved: false,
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

const attempt = (
  overrides: Partial<ScoredQuizAttempt> = {},
): ScoredQuizAttempt => ({
  level: 1,
  correctCount: 2,
  answeredCount: 2,
  leaves: 0,
  submitted: true,
  ...overrides,
});

describe("correctAnswerPoints", () => {
  test("5, 7 and 10 by level, clamped outside it", () => {
    expect([1, 2, 3].map(correctAnswerPoints)).toEqual([5, 7, 10]);
    expect(correctAnswerPoints(0)).toBe(5);
    expect(correctAnswerPoints(9)).toBe(10);
  });
});

describe("stored points", () => {
  test("are kept doubled so halves are integers", () => {
    expect(toStoredPoints(7.5)).toBe(15);
    expect(fromStoredPoints(15)).toBe(7.5);
    expect(fromStoredPoints(toStoredPoints(12))).toBe(12);
  });
});

describe("scoreQuizAttempt", () => {
  test("5 for answering plus the level's points for each hit", () => {
    expect(scoreQuizAttempt(attempt()).points).toBe(15);
    expect(scoreQuizAttempt(attempt({ level: 2 })).points).toBe(5 + 2 * 7);
    expect(scoreQuizAttempt(attempt({ level: 3 })).points).toBe(5 + 2 * 10);
  });

  test("the stored points of mixed-level hits win over the attempt's level", () => {
    // One hit of level 1 (5) and one of level 3 (10) in a level 2 attempt.
    expect(
      scoreQuizAttempt(attempt({ level: 2, correctPoints: 15 })).points,
    ).toBe(20);
    expect(
      scoreQuizAttempt(attempt({ level: 2, correctPoints: null })).points,
    ).toBe(5 + 2 * 7);
  });

  test("each leave takes 7.5 off", () => {
    expect(scoreQuizAttempt(attempt({ leaves: 1 }))).toEqual({
      points: 15 - QUIZ_LEAVE_PENALTY,
      penalty: 7.5,
    });
  });

  test("never below zero", () => {
    expect(scoreQuizAttempt(attempt({ leaves: 9 })).points).toBe(0);
    expect(scoreQuizAttempt(attempt({ leaves: 9 })).penalty).toBe(67.5);
  });

  test("an open or blank attempt scores nothing", () => {
    expect(scoreQuizAttempt(attempt({ submitted: false })).points).toBe(0);
    expect(scoreQuizAttempt(attempt({ answeredCount: 0 })).points).toBe(0);
  });
});

describe("scoreProgress with a server-graded attempt", () => {
  const content = { kind: "article" as const, quiz };

  test("the attempt decides the quiz points, the reading is kept", () => {
    expect(
      scoreProgress(content, {
        readAt,
        quizAnswers: null,
        quizAttempt: attempt({ leaves: 1 }),
      }),
    ).toEqual({
      readings: 1,
      quizzes: 1,
      correctAnswers: 2,
      points: 10 + 7.5,
      halved: false,
    });
  });

  test("answers graded on the device are ignored once there is an attempt", () => {
    expect(
      scoreProgress(content, {
        readAt,
        quizAnswers: [1, 0],
        quizAttempt: attempt({ submitted: false }),
      }),
    ).toEqual({
      readings: 1,
      quizzes: 0,
      correctAnswers: 0,
      points: 10,
      halved: false,
    });
  });

  test("a stand-alone quiz is only its attempt", () => {
    expect(
      scoreProgress(
        { kind: "quiz", quiz },
        { readAt, quizAnswers: null, quizAttempt: attempt({ leaves: 1 }) },
      ).points,
    ).toBe(7.5);
  });
});

describe("halved days", () => {
  const content = { kind: "article" as const, quiz };

  test("halvePoints rounds down to a multiple of 0.5", () => {
    expect(halvePoints(15)).toBe(7.5);
    expect(halvePoints(7.5)).toBe(3.5);
    expect(halvePoints(10)).toBe(5);
    expect(halvePoints(0.5)).toBe(0);
  });

  test("a halved day counts half its reading and half its quiz", () => {
    const score = scoreProgress(content, {
      readAt,
      quizAnswers: null,
      recovery: "halved",
      quizAttempt: attempt({ leaves: 1 }),
    });
    // Reading 10 -> 5, quiz 15 - 7.5 = 7.5 -> 3.5.
    expect(score).toEqual({
      readings: 1,
      quizzes: 1,
      correctAnswers: 2,
      points: 5 + 3.5,
      halved: true,
    });
  });

  test("a halved day with answers graded on the device counts half too", () => {
    const score = scoreProgress(content, {
      readAt,
      quizAnswers: [1, 0],
      recovery: "halved",
    });
    expect(score.points).toBe(
      halvePoints(READING_POINTS) +
        halvePoints(QUIZ_POINTS + 2 * CORRECT_ANSWER_POINTS),
    );
  });

  test("on time and grace days count in full", () => {
    for (const recovery of ["on_time", "grace", undefined] as const) {
      const score = scoreProgress(content, {
        readAt,
        quizAnswers: null,
        recovery,
      });
      expect(score).toMatchObject({ points: 10, halved: false });
    }
  });

  test("an unread day stays at zero whatever its recovery", () => {
    expect(
      scoreProgress(content, {
        readAt: null,
        quizAnswers: null,
        recovery: "halved",
      }).points,
    ).toBe(0);
  });
});
