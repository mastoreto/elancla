import { describe, expect, test } from "bun:test";
import { chapterVerses } from "./chapterVerses";

describe("chapterVerses", () => {
  test("joins each verse's spans, across blocks, and skips headings", () => {
    const verses = chapterVerses(23, [
      { kind: "title", spans: [{ text: "Salmo de David." }] },
      {
        kind: "poetry",
        spans: [
          { text: "1", verse: 1 },
          { text: "El " },
          { text: "Señor", smallCaps: true },
        ],
      },
      { kind: "poetryIndent", spans: [{ text: "es mi pastor;" }] },
      {
        kind: "poetry",
        spans: [{ text: "2", verse: 2 }, { text: "  en verdes pastos " }],
      },
    ]);
    expect(verses).toEqual([
      { chapter: 23, verse: 1, text: "El Señor es mi pastor;" },
      { chapter: 23, verse: 2, text: "en verdes pastos" },
    ]);
  });

  test("drops text before the first verse label", () => {
    expect(
      chapterVerses(1, [{ kind: "paragraph", spans: [{ text: "intro" }] }]),
    ).toEqual([]);
  });
});
