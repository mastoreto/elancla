import { interpolate } from '../interpolate';
import { pluralize } from '../pluralize';

interface DaysCountMessages {
  daysCount: string;
  daysCountOne: string;
}

/** "1 día", "2 días": the counter of days in the language of the app. */
export function formatDaysCount(
  locale: string,
  messages: DaysCountMessages,
  count: number
): string {
  const template = pluralize(locale, count, {
    one: messages.daysCountOne,
    other: messages.daysCount,
  });
  return interpolate(template, { count });
}
