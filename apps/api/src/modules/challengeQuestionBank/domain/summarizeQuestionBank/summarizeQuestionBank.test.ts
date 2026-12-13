import { describe, expect, test } from "bun:test";
import type { ChallengeQuestionDto } from "@ancla/contracts";
import { summarizeQuestionBank } from "./summarizeQuestionBank";

const question = (
  level: 1 | 2 | 3,
  status: ChallengeQuestionDto["status"],
): ChallengeQuestionDto => ({
  id: crypto.randomUUID(),
  devotionalId: crypto.randomUUID(),
  locale: "es",
  level,
  prompt: "p",
  options: ["a", "b", "c"],
  correctIndex: 0,
  explanation: null,
  source: "AI",
  status,
  model: null,
  timesServed: 0,
  timesCorrect: 0,
  createdAt: new Date().toISOString(),
});

describe("summarizeQuestionBank", () => {
  test("always gives the three levels and counts by status", () => {
    const levels = summarizeQuestionBank([
      question(1, "APPROVED"),
      question(1, "PENDING"),
      question(1, "DISCARDED"),
      question(3, "PENDING"),
    ]);
    expect(levels.map((level) => level.level)).toEqual([1, 2, 3]);
    expect(levels[0]).toMatchObject({ approved: 1, pending: 1, discarded: 1 });
    expect(levels[1]).toMatchObject({ approved: 0, pending: 0 });
    expect(levels[2]?.questions).toHaveLength(1);
  });

  test("warns below 17 approved and stops at 17", () => {
    const enough = Array.from({ length: 17 }, () => question(2, "APPROVED"));
    const levels = summarizeQuestionBank([...enough, question(1, "APPROVED")]);
    expect(levels[0]?.belowMinimum).toBe(true);
    expect(levels[1]?.belowMinimum).toBe(false);
  });
});
