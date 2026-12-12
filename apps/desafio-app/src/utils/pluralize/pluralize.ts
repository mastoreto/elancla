export interface PluralForms {
  one: string;
  other: string;
}

// Hermes on Android has no Intl.PluralRules, so the CLDR rules of the app's three languages
// for whole counts live here: Portuguese (Brazil) treats 0 and 1 as singular; Spanish and
// English only 1.
const isSingular = (locale: string, count: number): boolean =>
  locale.startsWith('pt') ? count === 0 || count === 1 : count === 1;

/** The form of a counter that agrees with `count` in `locale`: "1 día", "2 días". */
export function pluralize(
  locale: string,
  count: number,
  forms: PluralForms
): string {
  return isSingular(locale, count) ? forms.one : forms.other;
}
