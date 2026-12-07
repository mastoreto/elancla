import { describe, expect, test } from "bun:test";
import { buildDevotionalEntries } from "./buildDevotionalEntries";

const NOW = new Date("2026-01-15T12:00:00Z");
const doc = { type: "doc", content: [] };

const devotional = (
  entityId: string,
  day: number,
  publishAt: string,
  translations: Record<string, unknown> = {
    es: { title: `Día ${day}`, slug: `dia-${day}`, body: doc },
  },
) => ({
  entityId,
  snapshot: { day, publishAt, translations, passage: {}, authorProfileId: "x" },
});

describe("buildDevotionalEntries", () => {
  const served = { locale: "en", defaultLocale: "es" };

  test("keeps only the edition's, by day, and marks the scheduled ones", () => {
    const entries = buildDevotionalEntries(
      [
        devotional("b", 2, "2026-01-20T09:00:00Z"),
        devotional("a", 1, "2026-01-13T09:00:00Z"),
        devotional("other", 1, "2025-01-13T09:00:00Z"),
      ],
      new Set(["a", "b"]),
      served,
      NOW,
    );
    expect(entries.map((entry) => [entry.entityId, entry.visible])).toEqual([
      ["a", true],
      ["b", false],
    ]);
  });

  test("serves the requested language and falls back to the default one", () => {
    const [own, fallback] = buildDevotionalEntries(
      [
        devotional("a", 1, "2026-01-13T09:00:00Z", {
          es: { title: "Uno", slug: "uno", body: doc },
          en: { title: "One", slug: "one", body: doc },
        }),
        devotional("b", 2, "2026-01-14T09:00:00Z"),
      ],
      new Set(["a", "b"]),
      served,
      NOW,
    );
    expect([own?.locale, own?.translation.title]).toEqual(["en", "One"]);
    expect(fallback?.locale).toBe("es");
  });
});
