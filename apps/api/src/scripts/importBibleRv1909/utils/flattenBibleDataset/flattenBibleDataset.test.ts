import { describe, expect, test } from "bun:test";
import {
  BIBLE_BOOK_CODES,
  BIBLE_BOOKS,
  bibleChapterVerses,
} from "@ancla/contracts";
import rv1909 from "../../data/rv1909.json";
import type { BibleDataset } from "../../types";
import { flattenBibleDataset } from "./flattenBibleDataset";

const EMPTY_BOOKS = Object.fromEntries(
  BIBLE_BOOK_CODES.map((code) => [code, [] as string[][]]),
) as BibleDataset;

describe("flattenBibleDataset", () => {
  test("numbers chapters and verses from 1 and skips empty verses", () => {
    const rows = flattenBibleDataset(
      { ...EMPTY_BOOKS, Gen: [["En el principio", "", "Y dijo Dios"], ["Y"]] },
      "X",
    );
    expect(rows).toEqual([
      {
        version: "X",
        book: "Gen",
        chapter: 1,
        verse: 1,
        text: "En el principio",
      },
      { version: "X", book: "Gen", chapter: 1, verse: 3, text: "Y dijo Dios" },
      { version: "X", book: "Gen", chapter: 2, verse: 1, text: "Y" },
    ]);
  });

  test("rejects a dataset with a missing or unknown book", () => {
    const { Gen: _gen, ...withoutGenesis } = EMPTY_BOOKS;
    expect(() => flattenBibleDataset(withoutGenesis, "X")).toThrow("no Gen");
    expect(() => flattenBibleDataset({ ...EMPTY_BOOKS, Foo: [] }, "X")).toThrow(
      "Unknown books",
    );
  });
});

describe("the bundled RV1909 dataset", () => {
  const rows = flattenBibleDataset(rv1909 as BibleDataset, "RV1909");
  const verse = (book: string, chapter: number, number: number) =>
    rows.find(
      (r) => r.book === book && r.chapter === chapter && r.verse === number,
    )?.text;

  test("has the 66 books of the canon and the chapters of each", () => {
    const books = new Set(rows.map((row) => row.book));
    expect(books.size).toBe(66);
    for (const { code, chapters } of BIBLE_BOOKS) {
      const found = new Set(
        rows.filter((row) => row.book === code).map((row) => row.chapter),
      );
      expect(found.size).toBe(chapters);
    }
  });

  test("has about 31 thousand verses, none beyond the verse table of the contracts", () => {
    expect(rows.length).toBeGreaterThan(31_000);
    expect(rows.length).toBeLessThanOrEqual(31_102);
    for (const row of rows) {
      expect(row.verse).toBeLessThanOrEqual(
        bibleChapterVerses(
          row.book as (typeof BIBLE_BOOK_CODES)[number],
          row.chapter,
        ),
      );
    }
  });

  test("reads as the Reina-Valera 1909 (not the 1960 revision)", () => {
    expect(verse("John", 3, 16)).toBe(
      "Porque de tal manera amó Dios al mundo, que ha dado á su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.",
    );
    expect(verse("Eph", 2, 8)).toBe(
      "Porque por gracia sois salvos por la fe; y esto no de vosotros, pues es don de Dios:",
    );
    expect(verse("Gen", 1, 1)).toBe(
      "EN el principio crió Dios los cielos y la tierra.",
    );
  });
});
