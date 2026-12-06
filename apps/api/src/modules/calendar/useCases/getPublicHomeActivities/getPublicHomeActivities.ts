import type { HomeActivityDto } from "@ancla/contracts";
import type { PublicActivityRow } from "../../data";
import { toServiceKindDto } from "../../mappers";
import { resolvePublicWeekActivities } from "../resolvePublicWeekActivities";

/** The title in the served language, falling back to the default one, then to any. */
export function titleOf(
  activity: PublicActivityRow,
  locale: string,
  defaultLocale: string,
): string {
  const find = (wanted: string): string | undefined =>
    activity.translations.find((row) => row.locale === wanted)?.title;
  return (
    find(locale) ?? find(defaultLocale) ?? activity.translations[0]?.title ?? ""
  );
}

/**
 * The activities marked "show on home" of the schedule set in force this week, already inside
 * their validity window, in week order. The site builds its Sunday and closing blocks from them.
 */
export async function getPublicHomeActivities(
  organizationId: string,
  languages: { locale: string; defaultLocale: string },
  now: Date = new Date(),
): Promise<HomeActivityDto[]> {
  const slots = await resolvePublicWeekActivities(organizationId, now, {
    homeOnly: true,
  });
  return slots
    .map(({ weekday, activity }) => ({
      kind: toServiceKindDto(activity.serviceKind),
      weekday,
      start: activity.start,
      end: activity.end,
      title: titleOf(activity, languages.locale, languages.defaultLocale),
    }))
    .sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start));
}
