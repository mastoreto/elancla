import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@ancla/db";
import { passageText } from "./passageText";

const VERSION = "TEST-PASSAGE";
const FIXTURE = [
  [1, 1, "1 uno"],
  [1, 2, "1 dos"],
  [2, 1, "2 uno"],
  [2, 2, "2 dos"],
  [2, 3, "2 tres"],
  [3, 1, "3 uno"],
  [3, 2, "3 dos"],
] as const;

beforeAll(async () => {
  await db.bibleVerse.deleteMany({ where: { version: VERSION } });
  await db.bibleVerse.createMany({
    data: [
      ...FIXTURE.map(([chapter, verse, text]) => ({
        version: VERSION,
        book: "John",
        chapter,
        verse,
        text,
      })),
      // Same place in another book and in another version: must never leak in.
      {
        version: VERSION,
        book: "Acts",
        chapter: 2,
        verse: 1,
        text: "otro libro",
      },
      {
        version: "TEST-PASSAGE-2",
        book: "John",
        chapter: 2,
        verse: 1,
        text: "otra versión",
      },
    ],
  });
});

afterAll(async () => {
  await db.bibleVerse.deleteMany({
    where: { version: { in: [VERSION, "TEST-PASSAGE-2"] } },
  });
  await db.$disconnect();
});

const read = (passage: Parameters<typeof passageText>[0]) =>
  passageText(passage, VERSION);

describe("passageText", () => {
  test("a single verse", async () => {
    expect(await read({ book: "John", chapter: 2, verseFrom: 2 })).toBe(
      "2:2 2 dos",
    );
  });

  test("verses of one chapter", async () => {
    expect(
      await read({ book: "John", chapter: 2, verseFrom: 2, verseTo: 3 }),
    ).toBe("2:2 2 dos\n2:3 2 tres");
  });

  test("a whole chapter", async () => {
    expect(await read({ book: "John", chapter: 2 })).toBe(
      "2:1 2 uno\n2:2 2 dos\n2:3 2 tres",
    );
  });

  test("whole chapters", async () => {
    expect(await read({ book: "John", chapter: 1, chapterTo: 2 })).toBe(
      "1:1 1 uno\n1:2 1 dos\n2:1 2 uno\n2:2 2 dos\n2:3 2 tres",
    );
  });

  test("across chapters, in order", async () => {
    expect(
      await read({
        book: "John",
        chapter: 1,
        verseFrom: 2,
        chapterTo: 3,
        verseTo: 1,
      }),
    ).toBe("1:2 1 dos\n2:1 2 uno\n2:2 2 dos\n2:3 2 tres\n3:1 3 uno");
  });

  test("is empty when the version has no such verse", async () => {
    expect(await read({ book: "Rev", chapter: 1 })).toBe("");
    expect(await passageText({ book: "John", chapter: 2 }, "NOPE")).toBe("");
  });
});
