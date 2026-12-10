import {
  CHALLENGE_DAYS_PER_WEEK,
  type ChallengeStatsDto,
} from "@ancla/contracts";
import { listDevotionalRows } from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import { findOrganizationLocales } from "../../../public";
import { listEditionReaders } from "../../data";

const dateIn = (timezone: string, date: Date): string =>
  date.toLocaleDateString("en-CA", { timeZone: timezone });

/** Usage totals of an edition (D-62): numbers only, anonymous people included. */
export async function getChallengeStats(
  organizationId: string,
  editionId: string,
  now: Date,
): Promise<ChallengeStatsDto> {
  const [organization, rows, live] = await Promise.all([
    findOrganizationLocales(organizationId),
    listDevotionalRows(organizationId, editionId),
    listLiveSnapshots(organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const timezone = organization?.timezone ?? "UTC";
  const ids = new Set(rows.map((row) => row.id));
  const dayOf = new Map(
    live
      .filter((row) => ids.has(row.entityId))
      .map((row) => [
        row.entityId,
        Number((row.snapshot as { day?: number }).day),
      ]),
  );
  const totalDays = dayOf.size;
  const readers = await listEditionReaders(organizationId, [...ids]);
  const today = dateIn(timezone, now);
  const weeks = Array.from(
    { length: Math.floor(totalDays / CHALLENGE_DAYS_PER_WEEK) },
    (_, i) => ({
      week: i + 1,
      completed: 0,
    }),
  );
  let readToday = 0;
  let completed = 0;
  for (const reader of readers) {
    const days = new Set(
      reader.progress.map((row) => dayOf.get(row.devotionalId)),
    );
    if (reader.progress.some((row) => dateIn(timezone, row.readAt) === today))
      readToday++;
    if (totalDays > 0 && days.size >= totalDays) completed++;
    for (const week of weeks) {
      const first = (week.week - 1) * CHALLENGE_DAYS_PER_WEEK + 1;
      const all = Array.from(
        { length: CHALLENGE_DAYS_PER_WEEK },
        (_, i) => first + i,
      );
      if (all.every((day) => days.has(day))) week.completed++;
    }
  }
  return {
    participants: readers.length,
    registered: readers.filter((reader) => reader.email !== null).length,
    byClient: {
      web: readers.filter((reader) => reader.client === "WEB").length,
      android: readers.filter((reader) => reader.client === "ANDROID").length,
    },
    readToday,
    completed,
    weeks,
    pushSubscriptions: readers.filter(
      (reader) => reader._count.pushSubscriptions > 0,
    ).length,
  };
}
