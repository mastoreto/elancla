import { describe, expect, test } from "bun:test";
import { formatPassage } from "./formatPassage";

describe("formatPassage", () => {
  test("a whole chapter", () => {
    expect(formatPassage({ chapter: 3 }, "Juan")).toBe("Juan 3");
  });

  test("a single verse", () => {
    expect(formatPassage({ chapter: 3, verseFrom: 16 }, "Juan")).toBe(
      "Juan 3:16",
    );
  });

  test("a verse range inside one chapter", () => {
    expect(
      formatPassage({ chapter: 3, verseFrom: 16, verseTo: 18 }, "Juan"),
    ).toBe("Juan 3:16-18");
  });

  test("a chapter range", () => {
    expect(formatPassage({ chapter: 3, chapterTo: 4 }, "John")).toBe(
      "John 3-4",
    );
  });

  test("a range that crosses chapters names both verses", () => {
    expect(
      formatPassage(
        { chapter: 3, verseFrom: 16, chapterTo: 4, verseTo: 2 },
        "John",
      ),
    ).toBe("John 3:16-4:2");
  });

  test("treats null parts like absent ones", () => {
    expect(
      formatPassage(
        { chapter: 1, verseFrom: null, chapterTo: null, verseTo: null },
        "1 Corintios",
      ),
    ).toBe("1 Corintios 1");
  });

  test("ignores a verseTo without verseFrom", () => {
    expect(formatPassage({ chapter: 3, verseTo: 18 }, "Juan")).toBe("Juan 3");
  });
});
