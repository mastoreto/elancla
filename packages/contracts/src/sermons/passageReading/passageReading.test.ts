import { describe, expect, test } from "bun:test";
import {
  isPassageRead,
  MAX_READING_SECONDS,
  MIN_READING_SECONDS,
  minReadingSeconds,
  passageVerseCount,
} from "./passageReading";

describe("passageVerseCount", () => {
  test("a verse range", () => {
    expect(
      passageVerseCount({ book: "Eph", chapter: 2, verseFrom: 1, verseTo: 10 }),
    ).toBe(10);
  });
  test("a single verse", () => {
    expect(passageVerseCount({ book: "John", chapter: 3, verseFrom: 16 })).toBe(
      1,
    );
  });
  test("a whole chapter", () => {
    expect(passageVerseCount({ book: "John", chapter: 3 })).toBe(36);
  });
  test("whole chapters", () => {
    expect(passageVerseCount({ book: "Ruth", chapter: 1, chapterTo: 2 })).toBe(
      22 + 23,
    );
  });
  test("across chapters", () => {
    expect(
      passageVerseCount({
        book: "John",
        chapter: 3,
        verseFrom: 16,
        chapterTo: 4,
        verseTo: 2,
      }),
    ).toBe(21 + 2);
  });
});

describe("minReadingSeconds", () => {
  test("is ~4 s per verse", () => {
    expect(minReadingSeconds(20)).toBe(80);
  });
  test("has a floor and a ceiling", () => {
    expect(minReadingSeconds(1)).toBe(MIN_READING_SECONDS);
    expect(minReadingSeconds(0)).toBe(MIN_READING_SECONDS);
    expect(minReadingSeconds(500)).toBe(MAX_READING_SECONDS);
  });
});

describe("isPassageRead", () => {
  test("needs the end and the time", () => {
    expect(
      isPassageRead({ reachedEnd: true, elapsedSeconds: 40, minSeconds: 40 }),
    ).toBe(true);
    expect(
      isPassageRead({ reachedEnd: false, elapsedSeconds: 99, minSeconds: 40 }),
    ).toBe(false);
    expect(
      isPassageRead({ reachedEnd: true, elapsedSeconds: 10, minSeconds: 40 }),
    ).toBe(false);
  });
});
