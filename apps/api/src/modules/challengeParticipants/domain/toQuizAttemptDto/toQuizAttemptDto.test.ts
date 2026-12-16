import { describe, expect, test } from "bun:test";
import { toQuizAttemptDto } from "./toQuizAttemptDto";

const questions = [
  { prompt: "p", options: ["a", "b"], correctIndex: 1, explanation: "e" },
];
const base = {
  id: "11111111-1111-4111-8111-111111111111",
  level: 1,
  questions,
  answers: null,
  startedAt: new Date("2027-01-13T10:00:00.000Z"),
  expiresAt: new Date("2027-01-13T10:10:00.000Z"),
  submittedAt: null,
  leaves: [new Date("2027-01-13T10:02:00.000Z")],
};

describe("toQuizAttemptDto", () => {
  test("an open attempt shows the questions without answers, the time left and the penalty", () => {
    const dto = toQuizAttemptDto(base, new Date("2027-01-13T10:03:00.000Z"));
    expect(dto).toMatchObject({
      status: "open",
      remainingSeconds: 420,
      timeLimitSeconds: 600,
      leaves: 1,
      penaltyPoints: 7.5,
    });
    expect(JSON.stringify(dto)).not.toContain("correctIndex");
    expect(JSON.stringify(dto)).not.toContain('"e"');
  });

  test("time left never goes below zero", () => {
    const dto = toQuizAttemptDto(base, new Date("2027-01-13T11:00:00.000Z"));
    expect(dto).toMatchObject({ status: "open", remainingSeconds: 0 });
  });

  test("a submitted attempt shows the graded result", () => {
    const dto = toQuizAttemptDto(
      {
        ...base,
        answers: [1],
        submittedAt: new Date("2027-01-13T10:05:00.000Z"),
      },
      new Date("2027-01-13T10:06:00.000Z"),
    );
    expect(dto).toMatchObject({
      status: "submitted",
      result: {
        correctCount: 1,
        total: 1,
        leaves: 1,
        penaltyPoints: 7.5,
        points: 2.5,
      },
    });
  });

  test("a halved day shows its quiz points halved and says so", () => {
    const submitted = {
      ...base,
      answers: [1],
      leaves: [],
      submittedAt: new Date("2027-01-13T10:05:00.000Z"),
    };
    const now = new Date("2027-01-13T10:06:00.000Z");
    const full = toQuizAttemptDto(submitted, now);
    const halved = toQuizAttemptDto(submitted, now, { halved: true });
    if (full.status !== "submitted" || halved.status !== "submitted") {
      throw new Error("expected submitted attempts");
    }
    expect(full.result.halved).toBeUndefined();
    expect(halved.result.halved).toBe(true);
    expect(halved.result.points).toBe(Math.floor(full.result.points) / 2);
  });
});
