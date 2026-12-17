"use client";

import { SlidersHorizontal } from "lucide-react";
import type * as React from "react";
import { boardControlStyles } from "@/components/dashboard/board/board-field";
import { FilterChip } from "@/components/dashboard/board/filter-chip";
import { FilterSelect, type FilterSelectOption } from "@/components/dashboard/board/filter-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { MovementFilters } from "../../../../types";
import { AmountFilterField } from "../AmountFilterField";
import { PeriodFilter } from "../PeriodFilter";

/** The filters that live behind the button; the period counts once for its two days. */
const MORE_FILTER_KEYS = [
  "from",
  "fundId",
  "currency",
  "minAmount",
  "maxAmount",
  "documentStatus",
] as const satisfies readonly (keyof MovementFilters)[];

const moreFiltersPopoverMovementsPage = {
  trigger: cn(boardControlStyles.pill, "transition hover:bg-secondary"),
  triggerActive: cn("shadow-[inset_0_0_0_1.5px_var(--granada)]"),
  icon: cn("size-4 text-[var(--tinta-apagada)]"),
  count: cn(
    "grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white",
    "tabular-nums",
  ),
  content: cn("flex w-[min(92vw,22rem)] flex-col gap-4 rounded-2xl p-4"),
  group: cn("flex flex-col gap-2"),
  label: cn("text-xs font-bold text-[var(--tinta-apagada)]"),
  amounts: cn("grid grid-cols-2 gap-2"),
  amount: cn("w-full"),
};

export function countMoreFilters(filters: MovementFilters): number {
  return MORE_FILTER_KEYS.filter((key) => filters[key] !== undefined).length;
}

interface MoreFiltersPopoverProps {
  filters: MovementFilters;
  onFilterChange: (changes: Partial<Record<keyof MovementFilters, string | undefined>>) => void;
  /** Fund choices, the "all" option first. */
  fundOptions: FilterSelectOption[];
  /** Currency choices, or `null` when every account shares one currency. */
  currencyOptions: FilterSelectOption[] | null;
  /** The value a select shows when its filter is off. */
  allValue: string;
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={moreFiltersPopoverMovementsPage.group}>
      <span className={moreFiltersPopoverMovementsPage.label}>{label}</span>
      {children}
    </div>
  );
}

/** The less used filters of the cash book, behind one button that counts the active ones. */
export function MoreFiltersPopover({
  filters,
  onFilterChange,
  fundOptions,
  currencyOptions,
  allValue,
}: MoreFiltersPopoverProps) {
  const active = countMoreFilters(filters);
  const change = (key: "fundId" | "currency") => (value: string) =>
    onFilterChange({ [key]: value === allValue ? undefined : value });
  const pendingDocument = filters.documentStatus === "pending";

  return (
    <Popover>
      <PopoverTrigger asChild={true}>
        <button
          aria-label={active > 0 ? `Más filtros (${active} activos)` : "Más filtros"}
          className={cn(
            moreFiltersPopoverMovementsPage.trigger,
            active > 0 && moreFiltersPopoverMovementsPage.triggerActive,
          )}
          data-testid="movements-more-filters"
          type="button"
        >
          <SlidersHorizontal aria-hidden="true" className={moreFiltersPopoverMovementsPage.icon} />
          Filtros
          {active > 0 ? (
            <span aria-hidden="true" className={moreFiltersPopoverMovementsPage.count}>
              {active}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className={moreFiltersPopoverMovementsPage.content}>
        <FilterGroup label="Fechas">
          <PeriodFilter
            from={filters.from}
            onChange={(period) => onFilterChange(period)}
            to={filters.to}
          />
        </FilterGroup>
        <FilterGroup label="Fondo">
          <FilterSelect
            label="Filtrar por fondo"
            onValueChange={change("fundId")}
            options={fundOptions}
            value={filters.fundId ?? allValue}
          />
        </FilterGroup>
        {currencyOptions ? (
          <FilterGroup label="Moneda">
            <FilterSelect
              label="Filtrar por moneda"
              onValueChange={change("currency")}
              options={currencyOptions}
              value={filters.currency ?? allValue}
            />
          </FilterGroup>
        ) : null}
        <FilterGroup label="Monto">
          <div className={moreFiltersPopoverMovementsPage.amounts}>
            <AmountFilterField
              className={moreFiltersPopoverMovementsPage.amount}
              key={`min-${filters.minAmount ?? ""}`}
              label="Mínimo"
              onCommit={(minAmount) => onFilterChange({ minAmount })}
              value={filters.minAmount ?? ""}
            />
            <AmountFilterField
              className={moreFiltersPopoverMovementsPage.amount}
              key={`max-${filters.maxAmount ?? ""}`}
              label="Máximo"
              onCommit={(maxAmount) => onFilterChange({ maxAmount })}
              value={filters.maxAmount ?? ""}
            />
          </div>
        </FilterGroup>
        <FilterGroup label="Respaldo">
          <FilterChip
            active={pendingDocument}
            onClick={() =>
              onFilterChange({ documentStatus: pendingDocument ? undefined : "pending" })
            }
          >
            Solo con respaldo pendiente
          </FilterChip>
        </FilterGroup>
      </PopoverContent>
    </Popover>
  );
}
