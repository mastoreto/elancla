export interface PluralForms {
  one: string;
  other: string;
}

/** The form of a counter that agrees with `count` in `locale`: "1 día", "2 días". */
export function pluralize(
  locale: string,
  count: number,
  forms: PluralForms
): string {
  const category = new Intl.PluralRules(locale).select(count);
  return category === 'one' ? forms.one : forms.other;
}
