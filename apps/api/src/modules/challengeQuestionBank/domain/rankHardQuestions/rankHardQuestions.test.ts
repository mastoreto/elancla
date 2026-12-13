import { describe, expect, test } from "bun:test";
import { type QuestionUsage, rankHardQuestions } from "./rankHardQuestions";

const question = (
  id: string,
  timesServed: number,
  timesCorrect: number,
): QuestionUsage => ({
  id,
  devotionalId: "d",
  level: 1,
  prompt: id,
  timesServed,
  timesCorrect,
});

describe("rankHardQuestions", () => {
  test("orders by error rate and skips questions served too few times", () => {
    const ranked = rankHardQuestions(
      [
        question("easy", 20, 19),
        question("hard", 20, 4),
        question("noise", 3, 0),
        question("mid", 20, 10),
      ],
      { minServed: 10, limit: 10 },
    );
    expect(ranked.map((item) => item.id)).toEqual(["hard", "mid", "easy"]);
    expect(ranked.map((item) => Math.round(item.errorRate * 100))).toEqual([
      80, 50, 5,
    ]);
  });

  test("a tie in the rate goes to the more served question, then to the id", () => {
    const ranked = rankHardQuestions(
      [question("b", 10, 5), question("a", 10, 5), question("c", 20, 10)],
      { minServed: 10, limit: 10 },
    );
    expect(ranked.map((item) => item.id)).toEqual(["c", "a", "b"]);
  });

  test("keeps only the limit and never goes outside 0 to 1", () => {
    const ranked = rankHardQuestions(
      [question("a", 10, 0), question("b", 10, 12), question("c", 10, 3)],
      { minServed: 10, limit: 2 },
    );
    expect(ranked.map((item) => item.id)).toEqual(["a", "c"]);
    expect(
      rankHardQuestions([question("b", 10, 12)], { minServed: 1, limit: 1 })[0]
        ?.errorRate,
    ).toBe(0);
  });
});
