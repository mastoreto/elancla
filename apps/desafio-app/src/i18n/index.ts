import { type TeaserMessages, teaserMessages } from './messages';
import { pickLocale } from './utils/pickLocale';

export type { TeaserMessages } from './messages';

/** Messages in the device language. Hermes' Intl reports the device locale. */
export function getTeaserMessages(): TeaserMessages {
  const deviceLocale = Intl.DateTimeFormat().resolvedOptions().locale;
  return teaserMessages[pickLocale(deviceLocale)];
}
