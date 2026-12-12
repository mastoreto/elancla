import { describe, expect, test } from "bun:test";
import { isInPassageRange, passageRange } from "./passageRange";

const END = Number.MAX_SAFE_INTEGER;

describe("passageRange", () => {
  test("a whole chapter", () => {
    expect(passageRange({ book: "John", chapter: 3 })).toEqual({
      from: { chapter: 3, verse: 1 },
      to: { chapter: 3, verse: END },
    });
  });

  test("a single verse", () => {
    expect(passageRange({ book: "John", chapter: 3, verseFrom: 16 })).toEqual({
      from: { chapter: 3, verse: 16 },
      to: { chapter: 3, verse: 16 },
    });
  });

  test("verses of one chapter", () => {
    expect(
      passageRange({ book: "Eph", chapter: 2, verseFrom: 8, verseTo: 9 }),
    ).toEqual({ from: { chapter: 2, verse: 8 }, to: { chapter: 2, verse: 9 } });
  });

  test("whole chapters", () => {
    expect(passageRange({ book: "John", chapter: 3, chapterTo: 4 })).toEqual({
      from: { chapter: 3, verse: 1 },
      to: { chapter: 4, verse: END },
    });
  });

  test("across chapters", () => {
    expect(
      passageRange({
        book: "Eph",
        chapter: 2,
        verseFrom: 11,
        chapterTo: 3,
        verseTo: 2,
      }),
    ).toEqual({
      from: { chapter: 2, verse: 11 },
      to: { chapter: 3, verse: 2 },
    });
  });
});

describe("isInPassageRange", () => {
  const range = passageRange({
    book: "Eph",
    chapter: 2,
    verseFrom: 11,
    chapterTo: 3,
    verseTo: 2,
  });

  test.each([
    [2, 10, false],
    [2, 11, true],
    [2, 22, true],
    [3, 1, true],
    [3, 2, true],
    [3, 3, false],
    [1, 20, false],
    [4, 1, false],
  ])("chapter %i verse %i -> %p", (chapter, verse, expected) => {
    expect(isInPassageRange(range, { chapter, verse })).toBe(expected);
  });
});
