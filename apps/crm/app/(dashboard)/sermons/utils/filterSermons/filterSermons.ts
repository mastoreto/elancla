import type { SermonListItemDto } from "@ancla/contracts";
import type { SermonFilters } from "../../types";
import { sermonEffectiveState } from "../sermonEffectiveState";

export const NO_SERMON_FILTERS: SermonFilters = {
  search: "",
  seriesId: "",
  preacherId: "",
  status: "all",
};

function matchesSearch(sermon: SermonListItemDto, query: string): boolean {
  if (query === "") return true;
  const haystack = [sermon.title, sermon.preacher?.name, sermon.series?.title]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

/** Search (title, preacher, series), series, preacher and editorial state; all of them must match. */
export function filterSermons(
  sermons: readonly SermonListItemDto[],
  filters: SermonFilters,
): SermonListItemDto[] {
  const query = filters.search.trim().toLowerCase();
  return sermons.filter(
    (sermon) =>
      matchesSearch(sermon, query) &&
      (filters.seriesId === "" || sermon.series?.id === filters.seriesId) &&
      (filters.preacherId === "" || sermon.preacher?.id === filters.preacherId) &&
      (filters.status === "all" || sermonEffectiveState(sermon) === filters.status),
  );
}
