import { describe, expect, test } from "bun:test";
import { BIBLE_BOOKS } from "@ancla/contracts";
import { BIBLE_BOOK_NAMES } from "./bibleBookNames";

describe("BIBLE_BOOK_NAMES", () => {
  test("has a distinct name for each of the 66 books", () => {
    const names = BIBLE_BOOKS.map((book) => BIBLE_BOOK_NAMES[book.code]);
    expect(names).toHaveLength(66);
    expect(new Set(names).size).toBe(66);
  });
});
