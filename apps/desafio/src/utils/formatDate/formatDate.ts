import { type Locale, localeMeta } from 'src/i18n';

/** "13 de enero" on the church's wall clock. */
export function formatDay(
  iso: string,
  locale: Locale,
  timeZone: string
): string {
  return new Intl.DateTimeFormat(localeMeta[locale].htmlLang, {
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(new Date(iso));
}

/** A `YYYY-MM-DD` day as "13 de enero" (no time zone shift: it is already a calendar day). */
export function formatCalendarDay(date: string, locale: Locale): string {
  return formatDay(`${date}T12:00:00Z`, locale, 'UTC');
}
