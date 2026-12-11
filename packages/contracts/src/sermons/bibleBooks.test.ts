import { describe, expect, test } from "bun:test";
import {
  BIBLE_BOOKS,
  bibleBookChapters,
  bibleChapterVerses,
} from "./bibleBooks";
import { BIBLE_VERSE_COUNTS } from "./bibleVerseCounts";

describe("bibleChapterVerses", () => {
  test("knows the verses of a chapter", () => {
    expect(bibleChapterVerses("Gen", 1)).toBe(31);
    expect(bibleChapterVerses("Ps", 119)).toBe(176);
    expect(bibleChapterVerses("John", 3)).toBe(36);
  });

  test("is 0 for a chapter the book does not have", () => {
    expect(bibleChapterVerses("Jude", 2)).toBe(0);
  });

  test("has a verse count for every chapter of every book", () => {
    for (const { code } of BIBLE_BOOKS) {
      expect(BIBLE_VERSE_COUNTS[code]).toHaveLength(bibleBookChapters(code));
    }
  });
});
