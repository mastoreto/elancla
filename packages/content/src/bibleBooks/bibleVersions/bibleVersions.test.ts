import { expect, test } from "bun:test";
import { BIBLE_BOOKS } from "@ancla/contracts";
import { isBibleVersion, usfmChapter } from "./bibleVersions";

test("names a chapter the way YouVersion does", () => {
  expect(usfmChapter("Matt", 11)).toBe("MAT.11");
  expect(usfmChapter("1John", 4)).toBe("1JN.4");
});

test("every book of the canon has a USFM code", () => {
  for (const { code } of BIBLE_BOOKS)
    expect(usfmChapter(code, 1)).not.toBeNull();
  expect(usfmChapter("Tob", 1)).toBeNull();
});

test("only the offered versions are valid", () => {
  expect(isBibleVersion("NBLA")).toBe(true);
  expect(isBibleVersion("RVR1960")).toBe(false);
});
