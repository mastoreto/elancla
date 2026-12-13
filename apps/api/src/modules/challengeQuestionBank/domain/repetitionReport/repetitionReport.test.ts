import { describe, expect, test } from "bun:test";
import { repetitionReport } from "./repetitionReport";

describe("repetitionReport", () => {
  test("flags a level whose repetition passes 30%, not one exactly at it", () => {
    expect(
      repetitionReport([
        { level: 1, attempts: 10, rate: 0.31 },
        { level: 2, attempts: 10, rate: 0.3 },
        { level: 3, attempts: 10, rate: 0.12 },
      ]).map((item) => item.aboveTarget),
    ).toEqual([true, false, false]);
  });

  test("a level with nothing to compare has no rate and no warning", () => {
    expect(repetitionReport([{ level: 1, attempts: 1, rate: null }])).toEqual([
      { level: 1, attempts: 1, rate: null, aboveTarget: false },
    ]);
  });

  test("drops levels outside the three that exist", () => {
    expect(repetitionReport([{ level: 4, attempts: 3, rate: 0.9 }])).toEqual(
      [],
    );
  });
});
