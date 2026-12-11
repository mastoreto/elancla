import { describe, expect, test } from "bun:test";
import { rankingWeekOptions } from "./rankingWeekOptions";

describe("rankingWeekOptions", () => {
  test("lists Total and then every week", () => {
    expect(rankingWeekOptions(2)).toEqual([
      { value: "total", label: "Total" },
      { value: "1", label: "Semana 1" },
      { value: "2", label: "Semana 2" },
    ]);
  });

  test("keeps only Total for an edition without weeks", () => {
    expect(rankingWeekOptions(0)).toEqual([{ value: "total", label: "Total" }]);
  });
});
