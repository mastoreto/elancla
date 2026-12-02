import type { EditorialStateDto } from "@ancla/contracts";

/** `all` or one editorial state: the state of the version the list shows for a sermon. */
export type SermonStatusFilter = "all" | EditorialStateDto;

export interface SermonFilters {
  search: string;
  /** Empty means every series. */
  seriesId: string;
  /** Empty means every preacher. */
  preacherId: string;
  status: SermonStatusFilter;
}

/** A series as the selects offer it: its title in the default language. */
export interface SermonSeriesOption {
  id: string;
  title: string;
}
