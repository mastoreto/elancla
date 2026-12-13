import { DayNotAvailableError } from "../../domain";
import { type EditionDay, loadEditionDays } from "../loadEditionDays";

/** A released day of the active edition, with the church's default language. */
export async function loadQuizDay(
  organizationId: string,
  dayNumber: number,
  now: Date,
): Promise<{ day: EditionDay; defaultLocale: string; editionId: string }> {
  const { days, defaultLocale, edition } = await loadEditionDays(
    organizationId,
    now,
  );
  const day = days.find((item) => item.day === dayNumber && item.visible);
  if (!day || !edition) throw new DayNotAvailableError();
  return { day, defaultLocale, editionId: edition.id };
}
