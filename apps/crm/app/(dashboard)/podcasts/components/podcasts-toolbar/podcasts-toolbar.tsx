"use client";

import { EDITORIAL_STATES } from "@ancla/contracts";
import { FilterSelect, type FilterSelectOption } from "@/components/dashboard/board/filter-select";
import { SearchField } from "@/components/dashboard/board/search-field";
import { stateLabel } from "@/components/editorial/editorial-status-bar";
import { cn } from "@/lib/utils";
import type { EpisodeFilters, EpisodeStatusFilter } from "../../types";

const ALL = "__all__";

const podcastsToolbarPodcastsPage = {
  container: cn("flex flex-wrap items-center gap-2.5"),
  search: cn("w-full sm:w-[300px]"),
};

// A replaced revision is never the one an episode shows.
const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: ALL, label: "Estado: todos" },
  ...EDITORIAL_STATES.filter((state) => state !== "superseded").map((state) => ({
    value: state,
    label: stateLabel(state),
  })),
];

export interface ShowFilterOption {
  id: string;
  name: string;
}

interface PodcastsToolbarProps {
  filters: EpisodeFilters;
  shows: readonly ShowFilterOption[];
  onFiltersChange: (filters: EpisodeFilters) => void;
}

/** Search plus show and editorial state selects. */
export function PodcastsToolbar({ filters, shows, onFiltersChange }: PodcastsToolbarProps) {
  const showOptions: FilterSelectOption[] = [
    { value: ALL, label: "Programa: todos" },
    ...shows.map(({ id, name }) => ({ value: id, label: name })),
  ];

  return (
    <div className={podcastsToolbarPodcastsPage.container}>
      <SearchField
        aria-label="Buscar episodio"
        className={podcastsToolbarPodcastsPage.search}
        data-testid="episode-search"
        onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        placeholder="Buscar episodio o programa…"
        showShortcut={false}
        value={filters.search}
      />
      <FilterSelect
        label="Programa"
        onValueChange={(value) =>
          onFiltersChange({ ...filters, showId: value === ALL ? "" : value })
        }
        options={showOptions}
        value={filters.showId || ALL}
      />
      <FilterSelect
        label="Estado"
        onValueChange={(value) =>
          onFiltersChange({
            ...filters,
            status: value === ALL ? "all" : (value as EpisodeStatusFilter),
          })
        }
        options={STATUS_OPTIONS}
        value={filters.status === "all" ? ALL : filters.status}
      />
    </div>
  );
}
