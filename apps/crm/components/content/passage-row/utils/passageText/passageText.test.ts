import { describe, expect, test } from "bun:test";
import { formatPassageText, parsePassageText } from "./passageText";

const parts = (text: string) => {
  const parsed = parsePassageText(text);
  return parsed.ok ? parsed.parts : parsed.error;
};

describe("parsePassageText", () => {
  test("reads each shape of reference", () => {
    expect(parts("Juan 3")).toEqual({
      book: "John",
      chapter: "3",
      verseFrom: "",
      chapterTo: "",
      verseTo: "",
    });
    expect(parts("Juan 3:16-18")).toMatchObject({ chapter: "3", verseFrom: "16", verseTo: "18" });
    expect(parts("Génesis 1-2")).toMatchObject({ book: "Gen", chapter: "1", chapterTo: "2" });
    expect(parts("Efesios 2:1-3:5")).toMatchObject({
      book: "Eph",
      verseFrom: "1",
      chapterTo: "3",
      verseTo: "5",
    });
    expect(parts("Rom 3.23")).toMatchObject({ book: "Rom", chapter: "3", verseFrom: "23" });
  });

  test("forgives accents, case, spaces and a unique prefix", () => {
    expect(parts("genesis 1")).toMatchObject({ book: "Gen" });
    expect(parts("1 sam 3")).toMatchObject({ book: "1Sam", chapter: "3" });
    expect(parts("Sal 23")).toMatchObject({ book: "Ps", chapter: "23" });
    expect(parts("Juan 1")).toMatchObject({ book: "John" });
  });

  test("a book alone leaves the chapter to fill", () => {
    expect(parts("Rut")).toMatchObject({ book: "Ruth", chapter: "" });
  });

  test("an unknown or ambiguous book is an error", () => {
    expect(parts("Hechizos 1")).toBe('No encontramos el libro "Hechizos".');
    expect(parts("Jo 1")).toBe('No encontramos el libro "Jo".');
  });
});

describe("formatPassageText", () => {
  test("goes back to the cited form", () => {
    for (const text of ["Juan 3", "Juan 3:16", "Juan 3:16-18", "Génesis 1-2", "Efesios 2:1-3:5"]) {
      const parsed = parsePassageText(text);
      expect(parsed.ok && formatPassageText(parsed.parts)).toBe(text);
    }
  });
});
