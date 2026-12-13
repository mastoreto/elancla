import { describe, expect, test } from "bun:test";
import { BIBLE_BOOKS } from "../bibleBooks";
import { toUsfm } from "./toUsfm";
import { USFM_BOOK_CODES } from "./usfmBookCodes";

describe("toUsfm", () => {
  test("maps every book of the canon to a valid, unique USFM code", () => {
    const seen = new Set<string>();
    for (const { code } of BIBLE_BOOKS) {
      const [reference] = toUsfm({ book: code, chapter: 1 });
      expect(reference).toBe(`${USFM_BOOK_CODES[code]}.1`);
      expect(USFM_BOOK_CODES[code]).toMatch(/^[1-3]?[A-Z]{2,3}$/);
      seen.add(USFM_BOOK_CODES[code]);
    }
    expect(seen.size).toBe(BIBLE_BOOKS.length);
  });

  test("known codes", () => {
    expect(toUsfm({ book: "Eph", chapter: 2 })).toEqual(["EPH.2"]);
    expect(toUsfm({ book: "John", chapter: 3, verseFrom: 16 })).toEqual([
      "JHN.3.16",
    ]);
    expect(toUsfm({ book: "1Cor", chapter: 13 })).toEqual(["1CO.13"]);
    expect(toUsfm({ book: "Ps", chapter: 23 })).toEqual(["PSA.23"]);
  });

  test("verse range inside a chapter", () => {
    expect(
      toUsfm({ book: "Eph", chapter: 2, verseFrom: 1, verseTo: 10 }),
    ).toEqual(["EPH.2.1-10"]);
  });

  test("a range of one verse is that verse", () => {
    expect(
      toUsfm({ book: "Eph", chapter: 2, verseFrom: 8, verseTo: 8 }),
    ).toEqual(["EPH.2.8"]);
  });

  test("whole chapters become one reference each", () => {
    expect(toUsfm({ book: "John", chapter: 3, chapterTo: 5 })).toEqual([
      "JHN.3",
      "JHN.4",
      "JHN.5",
    ]);
  });

  test("a range that crosses chapters is split at the chapter boundary", () => {
    expect(
      toUsfm({
        book: "John",
        chapter: 3,
        verseFrom: 16,
        chapterTo: 4,
        verseTo: 2,
      }),
    ).toEqual(["JHN.3.16-36", "JHN.4.1-2"]);
  });

  test("middle chapters of a cross-chapter range are whole", () => {
    expect(
      toUsfm({
        book: "Gen",
        chapter: 1,
        verseFrom: 30,
        chapterTo: 3,
        verseTo: 5,
      }),
    ).toEqual(["GEN.1.30-31", "GEN.2", "GEN.3.1-5"]);
  });
});
