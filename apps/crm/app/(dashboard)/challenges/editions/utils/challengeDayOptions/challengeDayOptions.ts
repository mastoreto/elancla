import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

const ISO_DATE = "yyyy-MM-dd";
const SHORT_DATE = "EEE d MMM";

export interface ChallengeDayOption {
  /** The date as the reading stores it (`yyyy-MM-dd`). */
  value: string;
  /** `Día 3 · lun 3 ene` */
  label: string;
}

/** One option per day of the edition, numbered from its start; empty until both dates exist. */
export function challengeDayOptions(startsOn: string, endsOn: string): ChallengeDayOption[] {
  if (startsOn === "" || endsOn === "") return [];
  const start = parseISO(startsOn);
  const days = differenceInCalendarDays(parseISO(endsOn), start) + 1;
  return Array.from({ length: Math.max(0, days) }, (_, index) => {
    const date = addDays(start, index);
    return {
      value: format(date, ISO_DATE),
      label: `Día ${index + 1} · ${format(date, SHORT_DATE, { locale: es })}`,
    };
  });
}

/** The whole span a reading covers, so a single day reads as 00:00 to 23:59. */
export function readingSpanText(startsOn: string, endsOn: string): string | undefined {
  if (startsOn === "" || endsOn === "") return undefined;
  const shown = (value: string) => format(parseISO(value), SHORT_DATE, { locale: es });
  return `Del ${shown(startsOn)} a las 00:00 al ${shown(endsOn)} a las 23:59.`;
}
