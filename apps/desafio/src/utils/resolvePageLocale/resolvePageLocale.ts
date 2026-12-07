import { defaultLocale, isLocale, type Locale } from 'src/i18n';

/**
 * The language of a `[...locale]` route: no prefix is the default one; a prefix must be another
 * enabled language (`/es/...` would duplicate the default). `null` means 404.
 */
export function resolvePageLocale(prefix: string | undefined): Locale | null {
  if (prefix === undefined) return defaultLocale;
  if (!isLocale(prefix) || prefix === defaultLocale) return null;
  return prefix;
}
