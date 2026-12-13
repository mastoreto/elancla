import { describe, expect, test } from "bun:test";
import { type AssignableQuestion, assignQuestions } from "./assignQuestions";

const question = (
  id: string,
  level: number,
  timesServed = 0,
): AssignableQuestion => ({
  id,
  level,
  prompt: id,
  options: ["a", "b"],
  correctIndex: 0,
  explanation: null,
  timesServed,
});

/** A deterministic source: cycles through the given values. */
const cycle = (...values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length] as number;
};
const ids = (questions: readonly AssignableQuestion[]) =>
  questions.map((item) => item.id);

describe("assignQuestions", () => {
  test("takes five questions of the level, the least served first", () => {
    const bank = [
      question("a", 2, 5),
      question("b", 2, 0),
      question("c", 2, 1),
      question("d", 2, 0),
      question("e", 2, 3),
      question("f", 2, 2),
      question("g", 2, 9),
    ];
    const picked = assignQuestions({ candidates: bank, level: 2 });
    expect(ids(picked).sort()).toEqual(["b", "c", "d", "e", "f"]);
  });

  test("breaks ties with the random source", () => {
    const bank = ["a", "b", "c", "d", "e", "f"].map((id) => question(id, 1));
    const first = assignQuestions({
      candidates: bank,
      level: 1,
      random: cycle(0.1, 0.9),
    });
    const second = assignQuestions({
      candidates: bank,
      level: 1,
      random: cycle(0.9, 0.1, 0.5),
    });
    expect(first).toHaveLength(5);
    expect(ids(first)).not.toEqual(ids(second));
  });

  test("never picks a question of another level while the level has enough", () => {
    const bank = [
      ...["a", "b", "c", "d", "e"].map((id) => question(id, 3, 40)),
      question("near", 2, 0),
    ];
    expect(ids(assignQuestions({ candidates: bank, level: 3 })).sort()).toEqual(
      ["a", "b", "c", "d", "e"],
    );
  });

  test("fills from the nearest level, the lower one on a tie, and orders easy to hard", () => {
    const bank = [
      question("l2a", 2),
      question("l2b", 2),
      question("l1a", 1),
      question("l1b", 1),
      question("l3a", 3),
      question("l3b", 3),
    ];
    const picked = assignQuestions({ candidates: bank, level: 2 });
    expect(ids(picked).slice(0, 2).sort()).toEqual(["l1a", "l1b"]);
    expect(ids(picked)[4]).toMatch(/^l3/);
    expect(picked.map((item) => item.level)).toEqual([1, 1, 2, 2, 3]);
  });

  test("a level 1 participant is filled from level 2 before level 3", () => {
    const bank = [
      question("a", 1),
      question("b", 1),
      question("c", 2),
      question("d", 2),
      question("e", 3),
      question("f", 3),
    ];
    const picked = assignQuestions({ candidates: bank, level: 1 });
    expect(ids(picked).slice(0, 4).sort()).toEqual(["a", "b", "c", "d"]);
    expect(ids(picked)[4]).toMatch(/^[ef]$/);
  });

  test("keeps the order of the bank inside a level", () => {
    const bank = ["a", "b", "c"].map((id) => question(id, 1));
    expect(
      ids(assignQuestions({ candidates: bank, level: 1, random: cycle(0.2) })),
    ).toEqual(["a", "b", "c"]);
  });

  test("a thin bank returns all it has; an empty one nothing", () => {
    expect(
      assignQuestions({
        candidates: [question("a", 1), question("b", 3)],
        level: 2,
      }),
    ).toHaveLength(2);
    expect(assignQuestions({ candidates: [], level: 1 })).toEqual([]);
  });
});
