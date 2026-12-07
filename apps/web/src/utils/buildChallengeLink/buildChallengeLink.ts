import type { SiteChallengeLink } from '@ancla/content';
import { defaultLocale, type Locale } from 'src/i18n/config';

/**
 * The challenge site's home in the visitor's language (D-61). That site keeps the default
 * language unprefixed, like this one: `<challenge url>/` and `<challenge url>/en/`.
 */
export function buildChallengeLink(
  challenge: SiteChallengeLink,
  locale: Locale
): string {
  const path = locale === defaultLocale ? '/' : `/${locale}/`;
  return new URL(path, challenge.url).toString();
}
