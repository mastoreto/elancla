import type { ChallengeEditionDto, ChallengeReading } from "@ancla/contracts";
import type { EditionRow } from "../../data";
import { toCalendarDate } from "../../domain";

export function toChallengeEditionDto(row: EditionRow): ChallengeEditionDto {
  return {
    id: row.id,
    year: row.year,
    startsOn: toCalendarDate(row.startsOn),
    endsOn: toCalendarDate(row.endsOn),
    readings: row.readings as unknown as ChallengeReading[],
    coverMediaId: row.coverMediaId,
    coverAlt: row.coverAlt,
    badgeMediaId: row.badgeMediaId,
    reminderDefaultHour: row.reminderDefaultHour,
    isActive: row.isActive,
    version: row.version,
    translations: Object.fromEntries(
      row.translations.map(
        ({
          locale,
          title,
          subtitle,
          description,
          seoDescription,
          badgeName,
        }) => [
          locale,
          { title, subtitle, description, seoDescription, badgeName },
        ],
      ),
    ),
    devotionalCount: row._count.devotionals,
  };
}
