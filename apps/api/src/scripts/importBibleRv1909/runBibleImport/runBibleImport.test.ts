import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "@ancla/db";
import { runBibleImport } from "./runBibleImport";

const VERSION = "TEST-IMPORT";
const row = (verse: number, text: string) => ({
  version: VERSION,
  book: "John",
  chapter: 3,
  verse,
  text,
});

// Prisma queries are lazy thenables: await them so they actually run.
beforeEach(async () => {
  await db.bibleVerse.deleteMany({ where: { version: VERSION } });
});
afterAll(async () => {
  await db.bibleVerse.deleteMany({ where: { version: VERSION } });
  await db.$disconnect();
});

describe("runBibleImport", () => {
  test("inserts the verses, also across batches of any size", async () => {
    const rows = Array.from({ length: 2500 }, (_, i) =>
      row(i + 1, `v${i + 1}`),
    );
    await runBibleImport(rows);
    expect(await db.bibleVerse.count({ where: { version: VERSION } })).toBe(
      2500,
    );
  });

  test("is idempotent and updates a changed text without duplicating", async () => {
    await runBibleImport([row(1, "uno"), row(2, "dos")]);
    const before = await db.bibleVerse.findMany({
      where: { version: VERSION },
      orderBy: { verse: "asc" },
    });
    await runBibleImport([row(1, "uno"), row(2, "dos corregido")]);
    const after = await db.bibleVerse.findMany({
      where: { version: VERSION },
      orderBy: { verse: "asc" },
    });
    expect(after.map((verse) => verse.text)).toEqual(["uno", "dos corregido"]);
    expect(after.map((verse) => verse.id)).toEqual(
      before.map((verse) => verse.id),
    );
  });
});
