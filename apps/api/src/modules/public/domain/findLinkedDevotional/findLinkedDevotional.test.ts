import { describe, expect, test } from "bun:test";
import type { DevotionalEntry } from "../buildDevotionalEntries";
import { devotionalKindOf, findLinkedDevotional } from "./findLinkedDevotional";

const entry = (
  entityId: string,
  fields: { kind?: "article" | "quiz"; linkedDevotionalId?: string },
  visible = true,
) =>
  ({
    entityId,
    visible,
    snapshot: { day: 1, ...fields },
  }) as unknown as DevotionalEntry;

describe("findLinkedDevotional", () => {
  const article = entry("a", { kind: "article" });
  const quiz = entry("q", { kind: "quiz", linkedDevotionalId: "a" });

  test("a quiz finds its article and an article finds its quiz", () => {
    expect(findLinkedDevotional(quiz, [article, quiz])).toBe(article);
    expect(findLinkedDevotional(article, [article, quiz])).toBe(quiz);
  });

  test("a pair that is not released yet is not offered", () => {
    const later = entry("q", { kind: "quiz", linkedDevotionalId: "a" }, false);
    expect(findLinkedDevotional(article, [article, later])).toBeUndefined();
    const laterArticle = entry("a", { kind: "article" }, false);
    expect(findLinkedDevotional(quiz, [laterArticle, quiz])).toBeUndefined();
  });

  test("a quiz without a link, or an article nobody links to, has no pair", () => {
    const loose = entry("q2", { kind: "quiz" });
    expect(findLinkedDevotional(loose, [article, loose])).toBeUndefined();
    expect(findLinkedDevotional(article, [article, loose])).toBeUndefined();
  });

  test("a snapshot without kind is an article", () => {
    const legacy = entry("old", {});
    expect(devotionalKindOf(legacy)).toBe("article");
    expect(findLinkedDevotional(legacy, [legacy, quiz])).toBeUndefined();
  });
});
