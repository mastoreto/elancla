import { describe, expect, test } from "bun:test";
import { devotionalContextFromSnapshot } from "./devotionalContext";

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});
const snapshot = (overrides: Record<string, unknown> = {}) => ({
  day: 3,
  passage: { book: "Eph", chapter: 1, verseFrom: 3, verseTo: 14 },
  translations: {
    es: {
      title: "Bendecidos",
      excerpt: "Un resumen",
      body: doc("Dios nos bendijo."),
    },
    en: { title: "Blessed" },
  },
  ...overrides,
});

describe("devotionalContextFromSnapshot", () => {
  test("reads title, plain text and passage in the church's language", () => {
    expect(devotionalContextFromSnapshot(snapshot(), "es")).toEqual({
      locale: "es",
      day: 3,
      title: "Bendecidos",
      text: "Un resumen\n\nDios nos bendijo.",
      passage: { book: "Eph", chapter: 1, verseFrom: 3, verseTo: 14 },
    });
  });

  test("a language without body has no context", () => {
    expect(devotionalContextFromSnapshot(snapshot(), "en")).toBeNull();
  });

  test("no passage, no snapshot or a stand-alone quiz give none", () => {
    expect(
      devotionalContextFromSnapshot(snapshot({ passage: undefined }), "es"),
    ).toBeNull();
    expect(devotionalContextFromSnapshot(null, "es")).toBeNull();
    expect(
      devotionalContextFromSnapshot(
        snapshot({ translations: { es: { title: "Quiz", quiz: [] } } }),
        "es",
      ),
    ).toBeNull();
  });
});
