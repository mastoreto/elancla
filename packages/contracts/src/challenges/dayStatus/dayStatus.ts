export type DayStatus = "read" | "missed" | "today" | "future";

interface DayStatusInput {
  readDays: ReadonlySet<number>;
  /** The last published day: the one the participant should read today. */
  latestAvailableDay: number;
}

/** Where a day of the edition stands for the participant, for calendars and week strips. */
export function dayStatus(
  day: number,
  { readDays, latestAvailableDay }: DayStatusInput,
): DayStatus {
  if (readDays.has(day)) return "read";
  if (day === latestAvailableDay) return "today";
  return day < latestAvailableDay ? "missed" : "future";
}
