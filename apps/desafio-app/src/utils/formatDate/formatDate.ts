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

/** "Sábado 12 de diciembre" on the church's wall clock, capitalized to open a line. */
export function formatLongDay(
  iso: string,
  locale: AppLocale,
  timeZone: string
): string {
  const text = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  })
    .format(new Date(iso))
    // es/pt write "sábado, 12 de…": the design reads "Sábado 12 de…".
    .replace(', ', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The weekday's initial ("S" for sábado) of a moment, on the church's wall clock. */
export function weekdayInitial(
  iso: string,
  locale: AppLocale,
  timeZone: string
): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: 'narrow',
    timeZone,
  })
    .format(new Date(iso))
    .toUpperCase();
}

/** "Jueves 10": the weekday and the day of the month, on the church's wall clock. */
export function formatWeekdayDay(
  iso: string,
  locale: AppLocale,
  timeZone: string
): string {
  const date = new Date(iso);
  const weekday = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: 'long',
    timeZone,
  }).format(date);
  const day = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    day: 'numeric',
    timeZone,
  }).format(date);
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${day}`;
}

/** "12 dic": a short day and month, on the church's wall clock. */
export function formatShortDay(
  iso: string,
  locale: AppLocale,
  timeZone: string
): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    day: 'numeric',
    month: 'short',
    timeZone,
  })
    .format(new Date(iso))
    .replace('.', '');
}
