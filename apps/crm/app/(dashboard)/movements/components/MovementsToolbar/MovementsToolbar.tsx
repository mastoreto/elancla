"use client";

import { MOVEMENT_KINDS, MOVEMENT_STATUSES } from "@ancla/contracts";
import { X } from "lucide-react";
import { FilterSelect, type FilterSelectOption } from "@/components/dashboard/board/filter-select";
import { MOVEMENT_KIND_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import type { MovementFilters, MovementsLookups, MovementsView } from "../../types";
import { CommittedSearchField } from "./components/CommittedSearchField";
import { MoreFiltersPopover } from "./components/MoreFiltersPopover";

const ALL = "all";

const STATUS_LABELS = {
  posted: "Registrados",
  pending_approval: "Por aprobar",
  rejected: "Rechazados",
  voided: "Anulados",
} as const;

const movementsToolbarMovementsPage = {
  filters: cn("flex flex-wrap items-center gap-2.5"),
  clear: cn(
    "inline-flex h-[34px] items-center gap-[7px] rounded-full bg-card px-3.5 text-[13px] font-semibold text-[var(--tinta-suave)]",
    "shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)] transition hover:bg-secondary",
  ),
  clearIcon: cn("size-3.5"),
};

interface MovementsToolbarProps {
  view: MovementsView;
  lookups: MovementsLookups;
  onFilterChange: (changes: Partial<Record<keyof MovementFilters, string | undefined>>) => void;
  onClear: () => void;
}

function withAll(allLabel: string, options: FilterSelectOption[]): FilterSelectOption[] {
  return [{ value: ALL, label: allLabel }, ...options];
}

/** The everyday filters in sight, the rest behind "Filtros"; every change goes to the address. */
export function MovementsToolbar({
  view,
  lookups,
  onFilterChange,
  onClear,
}: MovementsToolbarProps) {
  const { filters } = view;
  const currencies = [...new Set(lookups.accounts.map((account) => account.currency))];
  const accounts = lookups.accounts.filter((account) => account.archivedAt === null);
  const change = (key: keyof MovementFilters) => (value: string) =>
    onFilterChange({ [key]: value === ALL ? undefined : value });
  const filtering = Object.values(filters).some((value) => value !== undefined);

  return (
    <div className={movementsToolbarMovementsPage.filters}>
      <CommittedSearchField
        key={`q-${filters.q ?? ""}`}
        onCommit={(q) => onFilterChange({ q: q || undefined })}
        value={filters.q ?? ""}
      />
      <FilterSelect
        label="Filtrar por estado"
        onValueChange={change("status")}
        options={withAll(
          "Todos los estados",
          MOVEMENT_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
        )}
        value={filters.status ?? ALL}
      />
      <FilterSelect
        label="Filtrar por tipo"
        onValueChange={change("kind")}
        options={withAll(
          "Todos los tipos",
          MOVEMENT_KINDS.map((kind) => ({ value: kind, label: MOVEMENT_KIND_LABELS[kind] })),
        )}
        value={filters.kind ?? ALL}
      />
      <FilterSelect
        label="Filtrar por rubro"
        onValueChange={change("categoryId")}
        options={withAll(
          "Todos los rubros",
          lookups.categories.map((category) => ({ value: category.id, label: category.name })),
        )}
        value={filters.categoryId ?? ALL}
      />
      <FilterSelect
        label="Filtrar por cuenta"
        onValueChange={change("accountId")}
        options={withAll(
          "Todas las cuentas",
          accounts.map((account) => ({ value: account.id, label: account.name })),
        )}
        value={filters.accountId ?? ALL}
      />
      <MoreFiltersPopover
        allValue={ALL}
        currencyOptions={
          currencies.length > 1
            ? withAll(
                "Todas las monedas",
                currencies.map((currency) => ({ value: currency, label: currency })),
              )
            : null
        }
        filters={filters}
        fundOptions={withAll(
          "Todos los fondos",
          lookups.funds.map((fund) => ({ value: fund.id, label: fund.name })),
        )}
        onFilterChange={onFilterChange}
      />
      {filtering ? (
        <button className={movementsToolbarMovementsPage.clear} onClick={onClear} type="button">
          <X aria-hidden="true" className={movementsToolbarMovementsPage.clearIcon} />
          Limpiar
        </button>
      ) : null}
    </div>
  );
}
