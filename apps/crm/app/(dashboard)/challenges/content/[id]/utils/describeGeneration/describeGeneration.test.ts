import { describe, expect, test } from "bun:test";
import { describeGeneration } from "./describeGeneration";

const report = {
  created: 0,
  duplicates: 0,
  outsidePassage: 0,
  invalid: 0,
  failedLevels: [] as (1 | 2 | 3)[],
};

describe("describeGeneration", () => {
  test("says how many were generated", () => {
    expect(describeGeneration({ ...report, created: 75 })).toBe(
      "Se generaron 75 preguntas para revisar.",
    );
  });

  test("speaks in the singular for one question", () => {
    expect(describeGeneration({ ...report, created: 1 })).toBe(
      "Se generó 1 pregunta para revisar.",
    );
  });

  test("says when there was nothing to do", () => {
    expect(describeGeneration(report)).toBe("No hacía falta generar preguntas nuevas.");
  });

  test("lists what was discarded and the levels that failed", () => {
    const text = describeGeneration({
      ...report,
      created: 20,
      duplicates: 3,
      outsidePassage: 1,
      failedLevels: [2],
    });
    expect(text).toContain("3 repetidas, 1 con versículos fuera del pasaje");
    expect(text).toContain("Falló el nivel 2");
  });
});
