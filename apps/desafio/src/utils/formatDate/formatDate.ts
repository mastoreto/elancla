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

const capitalize = (text: string): string =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

function part(
  iso: string,
  locale: Locale,
  timeZone: string,
  options: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat(localeMeta[locale].htmlLang, {
    ...options,
    timeZone,
  }).format(new Date(iso));
}

/** "Sábado 12 de diciembre" (or "sábado 12 de diciembre" inside a sentence). */
export function formatLongDay(
  iso: string,
  locale: Locale,
  timeZone: string,
  capitalized = true
): string {
  const weekday = part(iso, locale, timeZone, { weekday: 'long' });
  const text = `${weekday} ${formatDay(iso, locale, timeZone)}`;
  return capitalized ? capitalize(text) : text;
}

/** "Jueves 10" (or "jueves 10" inside a sentence): the weekday and the day of the month. */
export function formatWeekdayDay(
  iso: string,
  locale: Locale,
  timeZone: string,
  capitalized = true
): string {
  const weekday = part(iso, locale, timeZone, { weekday: 'long' });
  const day = part(iso, locale, timeZone, { day: 'numeric' });
  const text = `${weekday} ${day}`;
  return capitalized ? capitalize(text) : text;
}

/** "S": the weekday's initial, for the week strip. */
export function formatWeekdayInitial(
  iso: string,
  locale: Locale,
  timeZone: string
): string {
  return part(iso, locale, timeZone, { weekday: 'narrow' }).toLocaleUpperCase();
}

/** "12 dic": the day and the short month. */
export function formatShortDay(
  iso: string,
  locale: Locale,
  timeZone: string
): string {
  return part(iso, locale, timeZone, {
    day: 'numeric',
    month: 'short',
  }).replace(/\.$/, '');
}

/** "6:00": the hour of a release on the church's wall clock (24 h, no leading zero). */
export function formatTime(
  iso: string,
  locale: Locale,
  timeZone: string
): string {
  return part(iso, locale, timeZone, {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: locale === 'en' ? 'h12' : 'h23',
  }).replace(/^0(?=\d)/, '');
}
