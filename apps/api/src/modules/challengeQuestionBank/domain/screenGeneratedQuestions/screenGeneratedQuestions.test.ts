import { describe, expect, test } from "bun:test";
import { screenGeneratedQuestions } from "./screenGeneratedQuestions";

const range = {
  from: { chapter: 1, verse: 3 },
  to: { chapter: 1, verse: 14 },
};
const question = (overrides: Record<string, unknown> = {}) => ({
  prompt: "¿Qué recibimos en Cristo?",
  options: ["Redención", "Riquezas", "Fama"],
  correctIndex: 0,
  explanation: "Efesios 1:7 dice que en él tenemos redención.",
  ...overrides,
});
const screen = (raw: unknown[], existingPrompts: string[] = [], limit = 10) =>
  screenGeneratedQuestions({ raw, range, existingPrompts, limit });

describe("screenGeneratedQuestions", () => {
  test("keeps a valid question", () => {
    const { accepted, report } = screen([question()]);
    expect(accepted).toHaveLength(1);
    expect(report).toEqual({ duplicates: 0, outsidePassage: 0, invalid: 0 });
  });

  test("drops what does not fit the schema", () => {
    const { accepted, report } = screen([
      question({ options: ["Solo una"] }),
      question({ correctIndex: 5 }),
      question({ prompt: "" }),
      "not a question",
    ]);
    expect(accepted).toHaveLength(0);
    expect(report.invalid).toBe(4);
  });

  test("drops a catch-all option", () => {
    const { report } = screen([
      question({ options: ["Redención", "Fama", "Todas las anteriores"] }),
    ]);
    expect(report.invalid).toBe(1);
  });

  test("drops duplicates of the bank and of the same answer", () => {
    const { accepted, report } = screen(
      [
        question({ prompt: "¿Qué es la redención?" }),
        question({ prompt: "que es la REDENCION" }),
        question({ prompt: "¿Qué recibimos en Cristo?" }),
      ],
      ["¿Qué recibimos en Cristo?"],
    );
    expect(accepted).toHaveLength(1);
    expect(report.duplicates).toBe(2);
  });

  test("drops a question that cites a verse outside the passage", () => {
    const { accepted, report } = screen([
      question({ explanation: "Ver Efesios 2:8." }),
    ]);
    expect(accepted).toHaveLength(0);
    expect(report.outsidePassage).toBe(1);
  });

  test("stops at the limit", () => {
    const raw = [1, 2, 3].map((n) => question({ prompt: `Pregunta ${n}` }));
    expect(screen(raw, [], 2).accepted).toHaveLength(2);
  });
});
