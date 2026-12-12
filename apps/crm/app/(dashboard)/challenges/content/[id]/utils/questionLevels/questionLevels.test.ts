import { describe, expect, test } from "bun:test";
import { approvedCounterLabel, LEVEL_NAMES } from "./questionLevels";

describe("questionLevels", () => {
  test("names the three levels", () => {
    expect(Object.keys(LEVEL_NAMES)).toEqual(["1", "2", "3"]);
  });

  test("the counter aims at the recommended 20", () => {
    expect(approvedCounterLabel(12)).toBe("Aprobadas: 12 de 20");
  });
});
