import { normalizeSearch } from "./normalizeSearch";

export type ReadingsFilter = "all" | "pending" | "quiz";

interface FilterableDay {
  day: number;
  kind: "article" | "quiz";
  title: string;
}

interface FilterInput {
  filter: ReadingsFilter;
  query: string;
  readDays: ReadonlySet<number>;
  /** How the passage of a day reads, so the search finds "Mateo 11". */
  passageOf: (day: number) => string;
}

/** The days the readings index shows for a filter and a search (accents and case ignored). */
export function filterDevotionals<Day extends FilterableDay>(
  devotionals: readonly Day[],
  { filter, query, readDays, passageOf }: FilterInput,
): Day[] {
  const needle = normalizeSearch(query);
  return devotionals.filter((item) => {
    if (filter === "pending" && readDays.has(item.day)) return false;
    if (filter === "quiz" && item.kind !== "quiz") return false;
    if (!needle) return true;
    return normalizeSearch(`${item.title} ${passageOf(item.day)}`).includes(
      needle,
    );
  });
}
