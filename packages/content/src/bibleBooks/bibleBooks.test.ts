import { describe, expect, test } from "bun:test";
import { BIBLE_BOOKS } from "@ancla/contracts";
import { bibleBookName, formatPassageIn } from "./bibleBooks";
import { BIBLE_BOOK_NAMES } from "./data";

describe("bible books", () => {
  test("every site language names the 66 books of the canon", () => {
    const codes = BIBLE_BOOKS.map(({ code }) => code).sort();
    for (const names of Object.values(BIBLE_BOOK_NAMES)) {
      expect(Object.keys(names).sort()).toEqual(codes);
    }
  });

  test("cites a passage in the requested language", () => {
    expect(
      formatPassageIn(
        { book: "Eph", chapter: 2, verseFrom: 1, verseTo: 9 },
        "es",
      ),
    ).toBe("Efesios 2:1-9");
    expect(bibleBookName("Eph", "xx")).toBe("Efesios");
  });
});
