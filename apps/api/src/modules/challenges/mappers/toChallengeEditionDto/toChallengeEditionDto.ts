import type { ChallengeEditionDto, ChallengeReading } from "@ancla/contracts";
import type { EditionRow } from "../../data";
import { deriveEditionStatus, toCalendarDate } from "../../domain";

/** `today` is the church's current date (`YYYY-MM-DD`): it decides whether the edition ended. */
export function toChallengeEditionDto(
  row: EditionRow,
  today: string,
): ChallengeEditionDto {
  const endsOn = toCalendarDate(row.endsOn);
  return {
    id: row.id,
    year: row.year,
    startsOn: toCalendarDate(row.startsOn),
    endsOn,
    readings: row.readings as unknown as ChallengeReading[],
    coverMediaId: row.coverMediaId,
    coverAlt: row.coverAlt,
    badgeMediaId: row.badgeMediaId,
    reminderDefaultHour: row.reminderDefaultHour,
    isActive: row.isActive,
    releaseMode: row.releaseMode,
    releaseHour: row.releaseHour,
    status: deriveEditionStatus({ ...row, endsOn }, today),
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
