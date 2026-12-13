import { useMemo } from 'react';
import {
  type AppMessages,
  getAppLocale,
  getMessages,
  type Locale,
} from '../../i18n';

/** The device's language and the app's messages in it. */
export function useMessages(): { locale: Locale; messages: AppMessages } {
  return useMemo(() => {
    const locale = getAppLocale();
    return { locale, messages: getMessages(locale) };
  }, []);
}
