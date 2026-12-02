const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;
const ISO_DATE_LENGTH = 10;

/**
 * "2026-11-16T15:00:00.000Z" → "16 nov 2026"; null → "—". It reads the date part as written, so
 * server and browser render the same text whatever their time zone.
 */
export function formatPlatformDate(iso: string | null): string {
  if (!iso) return "—";
  const [year, month, day] = iso.slice(0, ISO_DATE_LENGTH).split("-");
  const monthName = MONTHS[Number(month) - 1];
  return monthName ? `${Number(day)} ${monthName} ${year}` : "—";
}
