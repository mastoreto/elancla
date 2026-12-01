import type { SermonSeriesDto } from "@ancla/contracts";
import { formatPlatformDate } from "../../../utils/formatPlatformDate";

type SeriesCounts = Pick<SermonSeriesDto, "sermonCount" | "plannedCount">;
type SeriesRange = Pick<SermonSeriesDto, "firstPreachedOn" | "lastPreachedOn">;

/** "Sin sermones", "1 sermón", "4 sermones" or, with a planned total, "4 de 12 sermones". */
export function describeSeriesCount({ sermonCount, plannedCount }: SeriesCounts): string {
  if (plannedCount !== null) return `${sermonCount} de ${plannedCount} sermones`;
  if (sermonCount === 0) return "Sin sermones";
  return sermonCount === 1 ? "1 sermón" : `${sermonCount} sermones`;
}

/** "4 ene 2026 – 1 feb 2026", a single date when both ends match, or `null` without sermons. */
export function describeSeriesRange({
  firstPreachedOn,
  lastPreachedOn,
}: SeriesRange): string | null {
  if (!(firstPreachedOn && lastPreachedOn)) return null;
  const first = formatPlatformDate(firstPreachedOn);
  const last = formatPlatformDate(lastPreachedOn);
  return first === last ? first : `${first} – ${last}`;
}
