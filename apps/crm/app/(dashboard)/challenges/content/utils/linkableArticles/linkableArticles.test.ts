import { describe, expect, test } from "bun:test";
import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { linkableArticles } from "./linkableArticles";

const item = (
  overrides: Partial<ChallengeDevotionalListItemDto>,
): ChallengeDevotionalListItemDto => ({
  id: "id",
  editionId: "edition",
  day: 1,
  kind: "article",
  slug: null,
  title: "Título",
  releaseAt: null,
  authorProfileId: null,
  live: null,
  working: null,
  ...overrides,
});

describe("linkableArticles", () => {
  test("lists the titled articles with their day and leaves quizzes out", () => {
    const result = linkableArticles([
      item({ id: "a", day: 1, title: "Volver" }),
      item({ id: "q", day: 2, kind: "quiz", title: "Preguntas" }),
      item({ id: "b", day: 3, title: null }),
      item({ id: "c", day: null, title: "Sin día" }),
    ]);
    expect(result).toEqual([
      { id: "a", title: "Día 1: Volver" },
      { id: "c", title: "Sin día" },
    ]);
  });
});
