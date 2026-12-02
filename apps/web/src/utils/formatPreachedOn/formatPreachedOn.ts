/**
 * A sermon's `YYYY-MM-DD` date as a short localized date (`24 nov 2026`). The date has no time
 * zone, so it is formatted in UTC to never shift a day. `lang` is a BCP 47 tag.
 */
export function formatPreachedOn(preachedOn: string, lang: string): string {
  return new Intl.DateTimeFormat(lang, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(new Date(`${preachedOn}T00:00:00Z`))
    .replace(/\./g, '');
}
