export const locales = ['es', 'pt', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'es';

export const isLocale = (value: string | undefined): value is Locale =>
  locales.includes(value as Locale);

/** `html lang`, `hreflang` and Open Graph locale of each language. */
export const localeMeta: Record<
  Locale,
  { htmlLang: string; ogLocale: string }
> = {
  es: { htmlLang: 'es-UY', ogLocale: 'es_UY' },
  pt: { htmlLang: 'pt-BR', ogLocale: 'pt_BR' },
  en: { htmlLang: 'en', ogLocale: 'en_US' },
};
