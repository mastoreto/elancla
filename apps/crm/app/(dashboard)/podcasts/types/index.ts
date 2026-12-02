import type { EditorialStateDto } from "@ancla/contracts";

/** `all` or one editorial state: the state of the version the list shows for an episode. */
export type EpisodeStatusFilter = "all" | EditorialStateDto;

export interface EpisodeFilters {
  search: string;
  /** Empty means every show. */
  showId: string;
  status: EpisodeStatusFilter;
}

export interface SiteLocales {
  locales: readonly string[];
  defaultLocale: string;
}
