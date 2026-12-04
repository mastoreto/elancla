import { formatShortDate } from "@/lib/format-content";

/** "2026-12-03T10:00:00.000Z" → "3 dic" (the UTC day, like the rest of the content lists). */
export function formatIsoDay(isoDateTime: string): string {
  return formatShortDate(isoDateTime.slice(0, 10));
}
