const MS_PER_DAY = 86_400_000;

interface Reading {
  startsOn: string;
  endsOn: string;
  [key: string]: unknown;
}

/** `YYYY-MM-DD` of a date-only column (stored at UTC midnight). */
const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

/** Whole days from `from` to `to`, both date-only. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

export function shiftDay(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

const shiftIso = (day: string, days: number): string =>
  isoDay(shiftDay(new Date(`${day}T00:00:00Z`), days));

/**
 * The readings moved by `days`; the last one ends with the edition, so a plan that ran for fewer
 * days than the edition has (a test edition) still covers every day.
 */
export function shiftReadings(
  readings: readonly Reading[],
  days: number,
  endsOn: Date,
): Reading[] {
  return readings.map((reading, index) => ({
    ...reading,
    startsOn: shiftIso(reading.startsOn, days),
    endsOn:
      index === readings.length - 1
        ? isoDay(endsOn)
        : shiftIso(reading.endsOn, days),
  }));
}

/**
 * The snapshot of a devotional for the copy: every slug gets `suffix` (slugs are unique across
 * editions), and the quiz's link points at the copy of its article.
 */
export function copySnapshot(
  snapshot: Record<string, unknown>,
  suffix: string,
  copyOf: ReadonlyMap<string, string>,
): Record<string, unknown> {
  const translations = snapshot.translations as Record<
    string,
    Record<string, unknown>
  >;
  const linked = snapshot.linkedDevotionalId;
  return {
    ...snapshot,
    translations: Object.fromEntries(
      Object.entries(translations).map(([locale, translation]) => [
        locale,
        { ...translation, slug: `${translation.slug as string}-${suffix}` },
      ]),
    ),
    ...(typeof linked === "string"
      ? { linkedDevotionalId: copyOf.get(linked) ?? linked }
      : {}),
  };
}
