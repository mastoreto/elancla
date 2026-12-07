import type { ChallengeReading, SermonPassage } from "@ancla/contracts";

export interface DatedDocument {
  id: string;
  /** `publishedAt`, else `_createdAt`. */
  date: string;
  passage: SermonPassage | null;
}

export interface EditionPlan {
  year: number;
  startsOn: string;
  endsOn: string;
  readings: ChallengeReading[];
}

export interface DayPlan {
  year: number;
  day: number;
}

/** A `YYYY-MM-DD` day of an instant on the church's wall clock. */
function localDay(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** One reading per book: from its first to its last chapter, over the days it was read. */
function readingsOf(
  documents: readonly DatedDocument[],
  timeZone: string,
): ChallengeReading[] {
  const byBook = new Map<
    string,
    { first: number; last: number; from: string; to: string }
  >();
  for (const { passage, date } of documents) {
    if (!passage) continue;
    const day = localDay(date, timeZone);
    const last = passage.chapterTo ?? passage.chapter;
    const current = byBook.get(passage.book);
    byBook.set(passage.book, {
      first: Math.min(current?.first ?? passage.chapter, passage.chapter),
      last: Math.max(current?.last ?? last, last),
      from: current && current.from < day ? current.from : day,
      to: current && current.to > day ? current.to : day,
    });
  }
  return [...byBook].map(([book, range]) => ({
    passage: {
      book: book as SermonPassage["book"],
      chapter: range.first,
      ...(range.last > range.first ? { chapterTo: range.last } : {}),
    },
    startsOn: range.from,
    endsOn: range.to,
  }));
}

/**
 * The editions of the import (one per year of the church's calendar, D-61) and the day of each
 * document inside its year, in date order.
 */
export function assignEditionsAndDays(
  documents: readonly DatedDocument[],
  timeZone: string,
): { editions: EditionPlan[]; days: Map<string, DayPlan> } {
  const byYear = new Map<number, DatedDocument[]>();
  for (const document of documents) {
    const year = Number(localDay(document.date, timeZone).slice(0, 4));
    byYear.set(year, [...(byYear.get(year) ?? []), document]);
  }
  const editions: EditionPlan[] = [];
  const days = new Map<string, DayPlan>();
  for (const [year, list] of [...byYear].sort(([a], [b]) => a - b)) {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    for (const [index, document] of sorted.entries()) {
      days.set(document.id, { year, day: index + 1 });
    }
    const dates = sorted.map((document) => localDay(document.date, timeZone));
    editions.push({
      year,
      startsOn: dates[0] as string,
      endsOn: dates.at(-1) as string,
      readings: readingsOf(sorted, timeZone),
    });
  }
  return { editions, days };
}
