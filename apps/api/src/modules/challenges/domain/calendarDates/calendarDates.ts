/** A `YYYY-MM-DD` of the contracts as the `@db.Date` value Prisma stores (UTC midnight). */
export function fromCalendarDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

/** A `@db.Date` value back to `YYYY-MM-DD`. */
export function toCalendarDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
