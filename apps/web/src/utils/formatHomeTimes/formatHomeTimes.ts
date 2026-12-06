import type { HomeActivity } from '@ancla/content';
import type { Locale } from 'src/i18n/config';
import { weekdayName } from 'src/utils/formatServiceTimes';

const SUNDAY = 0;

/**
 * The home activities as one phrase for running text: "Escuela bíblica 09:30 y culto 11:00". Only
 * the first title keeps its capital; an activity of another day names its day. Empty when none.
 */
export function formatHomeTimes(
  activities: readonly HomeActivity[],
  locale: Locale
): string {
  const items = activities.map((activity, index) => {
    const title =
      index === 0 ? activity.title : activity.title.toLocaleLowerCase(locale);
    const day =
      activity.weekday === SUNDAY
        ? ''
        : ` (${weekdayName(activity.weekday, locale, 'short')})`;
    return `${title}${day} ${activity.start}`;
  });
  return new Intl.ListFormat(locale, {
    style: 'long',
    type: 'conjunction',
  }).format(items);
}
