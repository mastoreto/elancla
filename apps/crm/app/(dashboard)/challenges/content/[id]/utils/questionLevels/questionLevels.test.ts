import { describe, expect, test } from "bun:test";
import {
  approvedCounterLabel,
  LEVEL_NAMES,
  REPETITION_WARNING,
  repetitionLabel,
} from "./questionLevels";

describe("questionLevels", () => {
  test("names the three levels", () => {
    expect(Object.keys(LEVEL_NAMES)).toEqual(["1", "2", "3"]);
  });

  test("the counter aims at the recommended 20", () => {
    expect(approvedCounterLabel(12)).toBe("Aprobadas: 12 de 20");
  });

  test("the repetition pill rounds the share and counts the attempts", () => {
    expect(repetitionLabel({ level: 1, attempts: 12, rate: 0.274, aboveTarget: false })).toBe(
      "Repetición: 27 % · 12 intentos",
    );
    expect(repetitionLabel({ level: 1, attempts: 2, rate: 0, aboveTarget: false })).toBe(
      "Repetición: 0 % · 2 intentos",
    );
  });

  test("with nothing to compare the pill says there is no data", () => {
    expect(repetitionLabel(undefined)).toBe("Repetición: sin datos todavía");
    expect(repetitionLabel({ level: 1, attempts: 1, rate: null, aboveTarget: false })).toBe(
      "Repetición: sin datos todavía",
    );
  });

  test("the warning names the 30% target", () => {
    expect(REPETITION_WARNING).toContain("30 %");
  });
});
