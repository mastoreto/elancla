import { describe, expect, test } from "bun:test";
import { describeCollected } from "./describeCollected";

describe("describeCollected", () => {
  test("speaks in the singular for one question", () => {
    expect(describeCollected({ created: 1, waiting: 0 })).toBe(
      "Llegó 1 pregunta nueva para revisar.",
    );
  });

  test("counts several questions", () => {
    expect(describeCollected({ created: 75, waiting: 0 })).toBe(
      "Llegaron 75 preguntas nuevas para revisar.",
    );
  });

  test("says why nothing arrived", () => {
    expect(describeCollected({ created: 0, waiting: 2 })).toContain("todavía no terminaron");
    expect(describeCollected({ created: 0, waiting: 0 })).toBe("No hay lotes esperando.");
  });
});
