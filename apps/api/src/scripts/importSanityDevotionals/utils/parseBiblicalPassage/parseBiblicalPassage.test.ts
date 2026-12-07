import { describe, expect, test } from "bun:test";
import { parseBiblicalPassage } from "./parseBiblicalPassage";

describe("parseBiblicalPassage", () => {
  test.each([
    ["Efesios 1", { book: "Eph", chapter: 1 }],
    ["Efesios 2:1-9", { book: "Eph", chapter: 2, verseFrom: 1, verseTo: 9 }],
    [
      "Efésios 2:11-22",
      { book: "Eph", chapter: 2, verseFrom: 11, verseTo: 22 },
    ],
    [
      " Efesios 6:10-20 ",
      { book: "Eph", chapter: 6, verseFrom: 10, verseTo: 20 },
    ],
    ["Efesios 1-6", { book: "Eph", chapter: 1, chapterTo: 6 }],
    [
      "1 Juan 1:1-2:2",
      { book: "1John", chapter: 1, verseFrom: 1, chapterTo: 2, verseTo: 2 },
    ],
    ["Colossians 3", { book: "Col", chapter: 3 }],
  ])("reads %p", (text, expected) => {
    expect(parseBiblicalPassage(text)).toEqual(expected as never);
  });

  test.each([
    "Libro inventado 3",
    "Efesios",
    "Efesios 99",
    "",
  ])("rejects %p", (text) => {
    expect(parseBiblicalPassage(text)).toBeNull();
  });
});
