export const LOCALES = ['es', 'en', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];

const DEFAULT_LOCALE: Locale = 'es';

function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** The app language for a device locale tag (`pt-BR` → `pt`), Spanish when unsupported. */
export function pickLocale(deviceLocale: string | undefined): Locale {
  const language = deviceLocale?.split(/[-_]/)[0]?.toLowerCase() ?? '';
  return isLocale(language) ? language : DEFAULT_LOCALE;
}
