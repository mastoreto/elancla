import type { HomeActivity } from '@ancla/content';
import type { Locale } from 'src/i18n/config';
import { weekdayName } from 'src/utils/formatServiceTimes';

export interface SundayRow {
  time: string;
  title: string;
  /** Empty when the activity has no description to show. */
  text: string;
}

export interface SundayRowsCopy {
  /** What each kind of service is about; an activity without a kind has no description. */
  descriptions: { worship: string; bibleSchool: string };
  /** The row that follows a worship with an end time. */
  end: { title: string; text: string };
}

const SUNDAY = 0;

/**
 * The rows of "this is a Sunday with us", one per activity marked "show on home" (already in
 * week order and inside their validity window). A worship with an end time adds the "service
 * ends" row right after it. Activities of other days name their day in the title.
 */
export function buildSundayRows(
  activities: readonly HomeActivity[],
  copy: SundayRowsCopy,
  locale: Locale
): SundayRow[] {
  return activities.flatMap((activity) => {
    const title =
      activity.weekday === SUNDAY
        ? activity.title
        : `${weekdayName(activity.weekday, locale, 'long')} · ${activity.title}`;
    const rows: SundayRow[] = [
      {
        time: activity.start,
        title,
        text: activity.kind ? copy.descriptions[activity.kind] : '',
      },
    ];
    if (activity.kind === 'worship' && activity.end) {
      rows.push({ time: activity.end, ...copy.end });
    }
    return rows;
  });
}
