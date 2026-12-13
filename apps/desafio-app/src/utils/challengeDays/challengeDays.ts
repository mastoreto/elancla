interface DaySummary {
  day: number;
  state: 'published' | 'next';
}

export interface ChallengeDays {
  /** The last day of the edition. */
  totalDays: number;
  /** The last day already published (0 before the first one). */
  latestAvailableDay: number;
}

/** The day counts the streaks and achievements need, from the edition's devotionals. */
export function challengeDays(
  devotionals: readonly DaySummary[]
): ChallengeDays {
  const days = devotionals.map((devotional) => devotional.day);
  const published = devotionals
    .filter((devotional) => devotional.state === 'published')
    .map((devotional) => devotional.day);
  return {
    totalDays: days.length > 0 ? Math.max(...days) : 0,
    latestAvailableDay: published.length > 0 ? Math.max(...published) : 0,
  };
}
