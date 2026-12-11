import { getLocales } from 'expo-localization';
import { type AppMessages, appMessages } from './messages';
import { type Locale, pickLocale } from './utils/pickLocale';

export type { AppMessages } from './messages';
export type { Locale } from './utils/pickLocale';

/** The app's language: the device's first language when supported, Spanish otherwise. */
export function getAppLocale(): Locale {
  return pickLocale(getLocales()[0]?.languageTag);
}

export function getMessages(locale: Locale): AppMessages {
  return appMessages[locale];
}
