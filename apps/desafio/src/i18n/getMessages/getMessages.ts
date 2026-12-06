import type { Locale } from '../config';
import en from '../messages/en/site.json';
import es from '../messages/es/site.json';
import pt from '../messages/pt/site.json';

export type Messages = typeof es;

const MESSAGES: Record<Locale, Messages> = { es, pt, en };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

/** `{name}` placeholders replaced by their value. */
export function interpolate(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}
