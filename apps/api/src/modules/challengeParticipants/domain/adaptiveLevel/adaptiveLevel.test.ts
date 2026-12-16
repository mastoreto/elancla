import { describe, expect, test } from "bun:test";
import {
  type GradedAttemptHistory,
  levelFromHistory,
  nextAdaptiveLevel,
} from "./adaptiveLevel";

const hits = (hit: number, miss: number): boolean[] => [
  ...Array<boolean>(hit).fill(true),
  ...Array<boolean>(miss).fill(false),
];

describe("nextAdaptiveLevel", () => {
  test("somebody new starts at the first level", () => {
    expect(nextAdaptiveLevel({ previousLevel: null, results: [] })).toBe(1);
  });

  test("too few answers do not move the level", () => {
    expect(nextAdaptiveLevel({ previousLevel: 2, results: hits(4, 0) })).toBe(
      2,
    );
  });

  test("80% or more of the window raises it, up to 3", () => {
    expect(nextAdaptiveLevel({ previousLevel: 1, results: hits(5, 0) })).toBe(
      2,
    );
    expect(nextAdaptiveLevel({ previousLevel: 1, results: hits(8, 2) })).toBe(
      2,
    );
    expect(nextAdaptiveLevel({ previousLevel: 3, results: hits(10, 0) })).toBe(
      3,
    );
  });

  test("40% or less lowers it, down to 1", () => {
    expect(nextAdaptiveLevel({ previousLevel: 3, results: hits(4, 6) })).toBe(
      2,
    );
    expect(nextAdaptiveLevel({ previousLevel: 2, results: hits(0, 5) })).toBe(
      1,
    );
    expect(nextAdaptiveLevel({ previousLevel: 1, results: hits(0, 10) })).toBe(
      1,
    );
  });

  test("in between it stays", () => {
    expect(nextAdaptiveLevel({ previousLevel: 2, results: hits(6, 4) })).toBe(
      2,
    );
    expect(nextAdaptiveLevel({ previousLevel: 2, results: hits(3, 2) })).toBe(
      2,
    );
  });

  test("only the latest ten answers count (newest first)", () => {
    const results = [...hits(0, 10), ...hits(10, 0)];
    expect(nextAdaptiveLevel({ previousLevel: 2, results })).toBe(1);
  });
});

const question = { prompt: "q", options: ["a", "b"], correctIndex: 0 };
const attempt = (
  level: number,
  answers: (number | null)[],
): GradedAttemptHistory => ({
  level,
  questions: answers.map(() => question),
  answers,
});

describe("levelFromHistory", () => {
  test("no attempts: the first level", () => {
    expect(levelFromHistory([])).toBe(1);
  });

  test("moves the level of the last attempt by its answers", () => {
    expect(levelFromHistory([attempt(1, [0, 0, 0, 0, 0])])).toBe(2);
    expect(levelFromHistory([attempt(2, [1, 1, 1, 1, 0])])).toBe(1);
    expect(levelFromHistory([attempt(2, [0, 0, 1, 1, 0])])).toBe(2);
  });

  test("looks across attempts up to ten answers", () => {
    const history = [
      attempt(2, [0, 0, 0, 0, 0]),
      attempt(1, [1, 1, 1, 1, 1]),
      attempt(1, [0, 0, 0, 0, 0]),
    ];
    // 5 hits of the newest + 5 misses of the second: 50%, stays.
    expect(levelFromHistory(history)).toBe(2);
  });

  test("a fully blank attempt is skipped", () => {
    const history = [
      attempt(3, [null, null, null, null, null]),
      attempt(2, [0, 0, 0, 0, 0]),
    ];
    expect(levelFromHistory(history)).toBe(3);
  });

  test("a blank answer inside an answered attempt is a miss", () => {
    expect(levelFromHistory([attempt(2, [0, null, null, null, null])])).toBe(1);
  });

  test("a written answer says nothing about the level", () => {
    const open = {
      kind: "open" as const,
      prompt: "¿Por qué?",
      options: [],
      correctIndex: -1,
    };
    const base = attempt(2, [0, 0, 0, 0, null]);
    const withOpen = {
      ...base,
      questions: [...base.questions.slice(0, 4), open],
    };
    // Four hits are too few to move the level; counting the open one as a miss would make five.
    expect(levelFromHistory([withOpen])).toBe(2);
    expect(levelFromHistory([base])).toBe(3);
  });
});
