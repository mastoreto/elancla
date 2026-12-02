"use client";

import { EDITORIAL_STATES } from "@ancla/contracts";
import { FilterSelect, type FilterSelectOption } from "@/components/dashboard/board/filter-select";
import { SearchField } from "@/components/dashboard/board/search-field";
import { stateLabel } from "@/components/editorial/editorial-status-bar";
import { cn } from "@/lib/utils";
import type { SermonFilters, SermonSeriesOption, SermonStatusFilter } from "../../types";
import type { SermonPreacherOption } from "../../utils/sermonPreacherOptions";

const ALL = "__all__";

const sermonsToolbarSermonsPage = {
  container: cn("flex flex-wrap items-center gap-2.5"),
  search: cn("w-full sm:w-[300px]"),
};

// A replaced revision is never the one a sermon shows.
const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: ALL, label: "Estado: todos" },
  ...EDITORIAL_STATES.filter((state) => state !== "superseded").map((state) => ({
    value: state,
    label: stateLabel(state),
  })),
];

interface SermonsToolbarProps {
  filters: SermonFilters;
  series: readonly SermonSeriesOption[];
  preachers: readonly SermonPreacherOption[];
  onFiltersChange: (filters: SermonFilters) => void;
}

/** Search plus series, preacher and editorial state selects. */
export function SermonsToolbar({
  filters,
  series,
  preachers,
  onFiltersChange,
}: SermonsToolbarProps) {
  const seriesOptions: FilterSelectOption[] = [
    { value: ALL, label: "Serie: todas" },
    ...series.map(({ id, title }) => ({ value: id, label: title })),
  ];
  const preacherOptions: FilterSelectOption[] = [
    { value: ALL, label: "Predicador: todos" },
    ...preachers.map(({ id, name }) => ({ value: id, label: name })),
  ];
  const fromSelect = (value: string): string => (value === ALL ? "" : value);

  return (
    <div className={sermonsToolbarSermonsPage.container}>
      <SearchField
        aria-label="Buscar sermón"
        className={sermonsToolbarSermonsPage.search}
        data-testid="sermon-search"
        onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        placeholder="Buscar sermón, predicador o serie…"
        showShortcut={false}
        value={filters.search}
      />
      <FilterSelect
        label="Serie"
        onValueChange={(value) => onFiltersChange({ ...filters, seriesId: fromSelect(value) })}
        options={seriesOptions}
        value={filters.seriesId || ALL}
      />
      <FilterSelect
        label="Predicador"
        onValueChange={(value) => onFiltersChange({ ...filters, preacherId: fromSelect(value) })}
        options={preacherOptions}
        value={filters.preacherId || ALL}
      />
      <FilterSelect
        label="Estado"
        onValueChange={(value) =>
          onFiltersChange({
            ...filters,
            status: value === ALL ? "all" : (value as SermonStatusFilter),
          })
        }
        options={STATUS_OPTIONS}
        value={filters.status === "all" ? ALL : filters.status}
      />
    </div>
  );
}
