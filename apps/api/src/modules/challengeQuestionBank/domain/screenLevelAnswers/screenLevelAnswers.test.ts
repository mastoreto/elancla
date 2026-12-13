import { describe, expect, test } from "bun:test";
import { screenLevelAnswers } from "./screenLevelAnswers";

const range = { from: { chapter: 1, verse: 3 }, to: { chapter: 1, verse: 14 } };
const question = (prompt: string) => ({
  prompt,
  options: ["Uno", "Dos", "Tres"],
  correctIndex: 0,
  explanation: "Ef 1:3.",
});
const ok = (...prompts: string[]): PromiseSettledResult<unknown[]> => ({
  status: "fulfilled",
  value: prompts.map(question),
});

describe("screenLevelAnswers", () => {
  test("keeps each level's questions with their level", () => {
    const { accepted } = screenLevelAnswers({
      jobs: [
        { level: 1, count: 5 },
        { level: 3, count: 5 },
      ],
      answers: [ok("A"), ok("B")],
      range,
      existingPrompts: [],
    });
    expect(accepted.map((q) => [q.level, q.prompt])).toEqual([
      [1, "A"],
      [3, "B"],
    ]);
  });

  test("a question repeated in another level or already in the bank is dropped", () => {
    const { accepted, report } = screenLevelAnswers({
      jobs: [
        { level: 1, count: 5 },
        { level: 2, count: 5 },
      ],
      answers: [ok("A", "Vieja"), ok("a")],
      range,
      existingPrompts: ["Vieja"],
    });
    expect(accepted).toHaveLength(1);
    expect(report.duplicates).toBe(2);
  });

  test("a failed level is reported and does not stop the others", () => {
    const { accepted, report } = screenLevelAnswers({
      jobs: [
        { level: 1, count: 5 },
        { level: 2, count: 5 },
      ],
      answers: [{ status: "rejected", reason: new Error("down") }, ok("B")],
      range,
      existingPrompts: [],
    });
    expect(report.failedLevels).toEqual([1]);
    expect(accepted).toHaveLength(1);
  });
});
