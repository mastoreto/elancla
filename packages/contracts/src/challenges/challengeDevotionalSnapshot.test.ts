import { describe, expect, test } from "bun:test";
import { challengeDevotionalSnapshot } from "./challengeDevotionalSnapshot";

const body = { type: "doc", content: [] };
const quiz = [
  { prompt: "¿Uno?", options: ["a", "b"], correctIndex: 0 },
  { prompt: "¿Dos?", options: ["a", "b"], correctIndex: 1 },
];
const base = {
  day: 1,
  passage: { book: "Eph", chapter: 1 },
  authorProfileId: crypto.randomUUID(),
};

describe("challengeDevotionalSnapshot", () => {
  test("a snapshot from before kinds existed is an article, with or without publishAt", () => {
    const old = {
      ...base,
      translations: { es: { title: "T", slug: "t", body } },
      publishAt: "2026-01-13T09:00:00Z",
    };
    expect(challengeDevotionalSnapshot.parse(old).kind).toBe("article");
    const { publishAt: _legacy, ...withoutPublishAt } = old;
    expect(
      challengeDevotionalSnapshot.safeParse(withoutPublishAt).success,
    ).toBe(true);
  });

  test("an article needs a body and cannot be linked", () => {
    const noBody = { ...base, translations: { es: { title: "T", slug: "t" } } };
    expect(challengeDevotionalSnapshot.safeParse(noBody).success).toBe(false);
    const linked = {
      ...base,
      translations: { es: { title: "T", slug: "t", body } },
      linkedDevotionalId: crypto.randomUUID(),
    };
    expect(challengeDevotionalSnapshot.safeParse(linked).success).toBe(false);
  });

  test("a quiz has questions, no body, and may be linked to an article", () => {
    const stored = {
      ...base,
      kind: "quiz",
      translations: { es: { title: "Q", slug: "q", quiz } },
      linkedDevotionalId: crypto.randomUUID(),
    };
    expect(challengeDevotionalSnapshot.safeParse(stored).success).toBe(true);
    const empty = {
      ...base,
      kind: "quiz",
      translations: { es: { title: "Q", slug: "q" } },
    };
    expect(challengeDevotionalSnapshot.safeParse(empty).success).toBe(false);
  });
});
