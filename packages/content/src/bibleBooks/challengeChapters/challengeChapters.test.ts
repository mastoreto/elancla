import { expect, test } from "bun:test";
import { challengeChapters } from "./challengeChapters";

test("collects every chapter of each passage by book", () => {
  const chapters = challengeChapters([
    { book: "Matt", chapter: 5, chapterTo: 6 },
    { book: "Matt", chapter: 11 },
    { book: "John", chapter: 3 },
  ]);
  expect([...(chapters.get("Matt") ?? [])]).toEqual([5, 6, 11]);
  expect([...(chapters.get("John") ?? [])]).toEqual([3]);
  expect(chapters.has("Gen")).toBe(false);
});
