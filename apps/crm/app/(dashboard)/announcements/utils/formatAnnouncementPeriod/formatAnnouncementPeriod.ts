import { isoToZonedLocal } from "@ancla/utils";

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

const EMPTY_PERIOD = "Sin fechas";

/** "2026-12-04T09:30" is the wall clock of the zone; "4 dic 2026, 09:30" is how the list shows it. */
function formatLocal(local: string): string {
  const [date = "", time = ""] = local.split("T");
  const [year, month, day] = date.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}, ${time}`;
}

/** One instant on the wall clock of the organization's zone. */
export function formatAnnouncementInstant(iso: string, timeZone: string): string {
  return formatLocal(isoToZonedLocal(iso, timeZone));
}

/** "4 dic 2026, 09:30 → 3 ene 2027, 09:30" in the zone; a draft with no dates says so. */
export function formatAnnouncementPeriod(
  startsAt: string | null,
  endsAt: string | null,
  timeZone: string,
): string {
  if (!startsAt || !endsAt) return EMPTY_PERIOD;
  return `${formatAnnouncementInstant(startsAt, timeZone)} → ${formatAnnouncementInstant(endsAt, timeZone)}`;
}
