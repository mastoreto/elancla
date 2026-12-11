import { describe, expect, test } from "bun:test";
import type { SermonPassage } from "@ancla/contracts";
import type { PassageValues } from "../../types";
import {
  emptyPassage,
  isPassageAccepted,
  isPassageBlank,
  passageFromStored,
  toPassageInput,
  validatePassage,
} from "./passageValues";

function passage(patch: Partial<PassageValues>): PassageValues {
  return { ...emptyPassage(), ...patch };
}

describe("passageValues mapping", () => {
  test("a stored passage goes to the inputs and back to the same reference", () => {
    const stored: SermonPassage = {
      book: "John",
      chapter: 3,
      verseFrom: 16,
      chapterTo: 4,
      verseTo: 2,
    };
    const values = passageFromStored(stored);
    expect(values.chapter).toBe("3");
    expect(toPassageInput(values)).toEqual(stored);
  });

  test("blank optional numbers are left out of what is sent", () => {
    expect(toPassageInput(passage({ book: "Ps", chapter: "23" }))).toEqual({
      book: "Ps",
      chapter: 23,
    });
  });

  test("a row nobody typed in is blank; one with a book is not", () => {
    expect(isPassageBlank(emptyPassage())).toBe(true);
    expect(isPassageBlank(passage({ book: "Gen" }))).toBe(false);
  });

  test("every new row has its own key", () => {
    expect(emptyPassage().key).not.toBe(emptyPassage().key);
  });
});

describe("validatePassage", () => {
  test("a reference of each shape is valid and the contract agrees", () => {
    const valid = [
      passage({ book: "John", chapter: "3" }),
      passage({ book: "John", chapter: "3", verseFrom: "16" }),
      passage({ book: "John", chapter: "3", verseFrom: "16", verseTo: "18" }),
      passage({ book: "John", chapter: "3", chapterTo: "4" }),
      passage({ book: "John", chapter: "3", verseFrom: "16", chapterTo: "4", verseTo: "2" }),
    ];
    for (const candidate of valid) {
      expect(validatePassage(candidate)).toEqual({});
      expect(isPassageAccepted(candidate)).toBe(true);
    }
  });

  test("the book is required", () => {
    expect(validatePassage(passage({ chapter: "3" })).book).toBeDefined();
  });

  test("the chapter has to exist in the chosen book", () => {
    expect(validatePassage(passage({ book: "Jude", chapter: "2" })).chapter).toContain("1 y 1");
    expect(validatePassage(passage({ book: "Ps", chapter: "151" })).chapter).toContain("150");
    expect(validatePassage(passage({ book: "Ps", chapter: "150" })).chapter).toBeUndefined();
    expect(validatePassage(passage({ book: "Ps", chapter: "" })).chapter).toBeDefined();
  });

  test("the final chapter goes after the first and exists in the book", () => {
    expect(
      validatePassage(passage({ book: "John", chapter: "3", chapterTo: "3" })).chapterTo,
    ).toBeDefined();
    expect(
      validatePassage(passage({ book: "John", chapter: "3", chapterTo: "22" })).chapterTo,
    ).toBeDefined();
  });

  test("verses need the right company", () => {
    const alone = validatePassage(passage({ book: "John", chapter: "3", verseTo: "18" }));
    expect(alone.verseTo).toContain("inicio");
    const descending = validatePassage(
      passage({ book: "John", chapter: "3", verseFrom: "18", verseTo: "16" }),
    );
    expect(descending.verseTo).toContain("mayor");
    const half = validatePassage(
      passage({ book: "John", chapter: "3", verseFrom: "16", chapterTo: "4" }),
    );
    expect(half.verseTo).toContain("final");
    const huge = validatePassage(passage({ book: "Ps", chapter: "119", verseFrom: "177" }));
    expect(huge.verseFrom).toContain("176");
  });

  test("whatever the messages reject, the contract rejects too", () => {
    const invalid = [
      passage({ book: "Jude", chapter: "2" }),
      passage({ book: "John", chapter: "3", chapterTo: "3" }),
      passage({ book: "John", chapter: "3", verseTo: "18" }),
      passage({ book: "John", chapter: "3", verseFrom: "18", verseTo: "16" }),
      passage({ book: "John", chapter: "3", verseFrom: "16", chapterTo: "4" }),
    ];
    for (const candidate of invalid) {
      expect(Object.keys(validatePassage(candidate)).length).toBeGreaterThan(0);
      expect(isPassageAccepted(candidate)).toBe(false);
    }
  });
});

describe("validatePassage verse limits", () => {
  const genesis = (patch: Partial<PassageValues>): PassageValues =>
    passage({ book: "Gen", chapter: "1", ...patch });

  test("a verse past the end of its chapter is rejected", () => {
    expect(validatePassage(genesis({ verseFrom: "32" })).verseFrom).toBe(
      "El versículo debe estar entre 1 y 31.",
    );
    expect(validatePassage(genesis({ verseFrom: "31" })).verseFrom).toBeUndefined();
  });

  test("the final verse is checked against the final chapter", () => {
    const across = genesis({ verseFrom: "1", chapterTo: "2", verseTo: "26" });
    expect(validatePassage(across).verseTo).toBe("El versículo debe estar entre 1 y 25.");
  });
});
