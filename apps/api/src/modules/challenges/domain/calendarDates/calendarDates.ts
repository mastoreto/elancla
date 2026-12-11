/** A `YYYY-MM-DD` of the contracts as the `@db.Date` value Prisma stores (UTC midnight). */
export function fromCalendarDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

/** The calendar date (`YYYY-MM-DD`) it is at `instant` on the wall clock of `timezone`. */
export function calendarDateIn(timezone: string, instant: Date): string {
  return instant.toLocaleDateString("en-CA", { timeZone: timezone });
}

/** A `@db.Date` value back to `YYYY-MM-DD`. */
export function toCalendarDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
