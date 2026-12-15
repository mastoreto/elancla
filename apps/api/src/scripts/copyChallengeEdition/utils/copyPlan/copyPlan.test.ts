import { describe, expect, test } from "bun:test";
import { copySnapshot, daysBetween, shiftDay, shiftReadings } from "./copyPlan";

describe("copyPlan", () => {
  test("days between two date-only values, and a shift", () => {
    const from = new Date("2025-01-20T00:00:00Z");
    const to = new Date("2026-12-15T00:00:00Z");
    const days = daysBetween(from, to);
    expect(shiftDay(from, days).toISOString().slice(0, 10)).toBe("2026-12-15");
  });

  test("readings move with the edition and the last one ends with it", () => {
    const readings = [
      {
        passage: { book: "Eph" },
        startsOn: "2025-01-20",
        endsOn: "2025-01-22",
      },
    ];
    expect(
      shiftReadings(readings, 694, new Date("2026-12-28T00:00:00Z")),
    ).toEqual([
      {
        passage: { book: "Eph" },
        startsOn: "2026-12-15",
        endsOn: "2026-12-28",
      },
    ]);
  });

  test("the copy gets suffixed slugs and its quiz points at the copied article", () => {
    const copyOf = new Map([["article-2025", "article-2026"]]);
    const snapshot = {
      day: 2,
      kind: "quiz",
      linkedDevotionalId: "article-2025",
      translations: {
        es: { slug: "repaso", title: "Repaso" },
        en: { slug: "review" },
      },
    };
    expect(copySnapshot(snapshot, "2026", copyOf)).toEqual({
      day: 2,
      kind: "quiz",
      linkedDevotionalId: "article-2026",
      translations: {
        es: { slug: "repaso-2026", title: "Repaso" },
        en: { slug: "review-2026" },
      },
    });
  });
});
