const MS_PER_DAY = 86_400_000;
const DAY_LENGTH = "2024-01-01".length;

/** The `YYYY-MM-DD` day before another one (month and year boundaries included). */
export function dayBefore(day: string): string {
  return new Date(Date.parse(day) - MS_PER_DAY)
    .toISOString()
    .slice(0, DAY_LENGTH);
}

/** Whole days from `from` to `to`, both `YYYY-MM-DD`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);
}
