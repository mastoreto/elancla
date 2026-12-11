const LOCALE_TAGS = { es: 'es-UY', pt: 'pt-BR', en: 'en' } as const;

type AppLocale = keyof typeof LOCALE_TAGS;

/** "13 de enero" on the church's wall clock. */
export function formatDay(
  iso: string,
  locale: AppLocale,
  timeZone: string
): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(new Date(iso));
}

/** A `YYYY-MM-DD` day as "13 de enero" (no time zone shift: it is already a calendar day). */
export function formatCalendarDay(date: string, locale: AppLocale): string {
  return formatDay(`${date}T12:00:00Z`, locale, 'UTC');
}

/** `07:00` for a reminder hour. */
export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}
