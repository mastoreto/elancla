import { describe, expect, test } from "bun:test";
import { buildDevotionalEntries } from "./buildDevotionalEntries";

const NOW = new Date("2026-01-15T12:00:00Z");
const doc = { type: "doc", content: [] };

const schedule = {
  edition: {
    startsOn: new Date("2026-01-13T00:00:00Z"),
    releaseMode: "DAILY",
    releaseHour: 6,
  },
  timezone: "UTC",
} as const;

const devotional = (
  entityId: string,
  day: number,
  translations: Record<string, unknown> = {
    es: { title: `Día ${day}`, slug: `dia-${day}`, body: doc },
  },
) => ({
  entityId,
  snapshot: { day, translations, passage: {}, authorProfileId: "x" },
});

describe("buildDevotionalEntries", () => {
  const served = { locale: "en", defaultLocale: "es" };

  test("keeps only the edition's, by day, and marks the scheduled ones", () => {
    const entries = buildDevotionalEntries(
      [
        devotional("c", 4, { es: { title: "x", slug: "x", body: doc } }),
        devotional("a", 1),
        devotional("other", 3),
      ],
      new Set(["a", "c"]),
      served,
      NOW,
      schedule,
    );
    expect(entries.map((entry) => [entry.entityId, entry.visible])).toEqual([
      ["a", true],
      ["c", false],
    ]);
  });

  test("a day is visible from its release instant, and ALL_AT_START opens them all", () => {
    const day3 = [devotional("a", 3)];
    const ids = new Set(["a"]);
    const dayThreeAt = new Date("2026-01-15T06:00:00Z");
    const before = new Date(dayThreeAt.getTime() - 1);
    const visibleAt = (now: Date) =>
      buildDevotionalEntries(day3, ids, served, now, schedule)[0]?.visible;
    expect(visibleAt(before)).toBe(false);
    expect(visibleAt(dayThreeAt)).toBe(true);
    const allAtStart = {
      ...schedule,
      edition: { ...schedule.edition, releaseMode: "ALL_AT_START" },
    } as const;
    expect(
      buildDevotionalEntries(day3, ids, served, NOW, allAtStart)[0]?.visible,
    ).toBe(true);
  });

  test("serves the requested language and falls back to the default one", () => {
    const [own, fallback] = buildDevotionalEntries(
      [
        devotional("a", 1, {
          es: { title: "Uno", slug: "uno", body: doc },
          en: { title: "One", slug: "one", body: doc },
        }),
        devotional("b", 2),
      ],
      new Set(["a", "b"]),
      served,
      NOW,
      schedule,
    );
    expect([own?.locale, own?.translation.title]).toEqual(["en", "One"]);
    expect(fallback?.locale).toBe("es");
  });
});
