import { describe, expect, test } from "bun:test";
import { citesOnlyWithin, findCitedVerses } from "./citedVerses";

const range = {
  from: { chapter: 1, verse: 3 },
  to: { chapter: 1, verse: 14 },
};

describe("findCitedVerses", () => {
  test("finds single verses, ranges and ranges across chapters", () => {
    expect(
      findCitedVerses("Ver Efesios 1:7, 1:3-5 y también 2:8-3:1."),
    ).toEqual([
      { chapter: 1, verse: 7 },
      { chapter: 1, verse: 3 },
      { chapter: 1, verse: 5 },
      { chapter: 2, verse: 8 },
      { chapter: 3, verse: 1 },
    ]);
  });

  test("ignores references without a chapter", () => {
    expect(findCitedVerses("Lo dice el versículo 7.")).toEqual([]);
  });
});

describe("citesOnlyWithin", () => {
  test("accepts verses of the passage and texts that cite nothing", () => {
    expect(citesOnlyWithin(range, "Según Ef 1:7, hay redención.")).toBe(true);
    expect(citesOnlyWithin(range, "Lo dice el texto.")).toBe(true);
  });

  test("rejects a verse outside the passage, even inside a range", () => {
    expect(citesOnlyWithin(range, "Ef 2:8 habla de la gracia.")).toBe(false);
    expect(citesOnlyWithin(range, "Ef 1:10-16")).toBe(false);
  });
});
