"use client";

import { MOVEMENT_KINDS, MOVEMENT_STATUSES, type TreasuryAccountDto } from "@ancla/contracts";
import { X } from "lucide-react";
import { FilterChip } from "@/components/dashboard/board/filter-chip";
import { FilterSelect, type FilterSelectOption } from "@/components/dashboard/board/filter-select";
import { MOVEMENT_KIND_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import type { MovementFilters, MovementsLookups, MovementsView } from "../../types";
import { AmountFilterField } from "./components/AmountFilterField";
import { CommittedSearchField } from "./components/CommittedSearchField";
import { PeriodFilter } from "./components/PeriodFilter";

const ALL = "all";

const STATUS_LABELS = {
  posted: "Registrados",
  pending_approval: "Por aprobar",
  rejected: "Rechazados",
  voided: "Anulados",
} as const;

const movementsToolbarMovementsPage = {
  container: cn("flex flex-col gap-3"),
  accounts: cn("flex flex-wrap items-center gap-2"),
  accountsLabel: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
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

const activeAccounts = (accounts: readonly TreasuryAccountDto[]) =>
  accounts.filter((account) => account.archivedAt === null);

/** Quick account switch and the filters of the cash book; every change goes to the address. */
export function MovementsToolbar({
  view,
  lookups,
  onFilterChange,
  onClear,
}: MovementsToolbarProps) {
  const { filters } = view;
  const currencies = [...new Set(lookups.accounts.map((account) => account.currency))];
  const change = (key: keyof MovementFilters) => (value: string) =>
    onFilterChange({ [key]: value === ALL ? undefined : value });
  const filtering = Object.values(filters).some((value) => value !== undefined);

  return (
    <div className={movementsToolbarMovementsPage.container}>
      <div className={movementsToolbarMovementsPage.accounts}>
        <span className={movementsToolbarMovementsPage.accountsLabel}>Cuenta</span>
        <FilterChip
          active={!filters.accountId}
          onClick={() => onFilterChange({ accountId: undefined })}
        >
          Todas
        </FilterChip>
        {activeAccounts(lookups.accounts).map((account) => (
          <FilterChip
            active={filters.accountId === account.id}
            key={account.id}
            onClick={() => onFilterChange({ accountId: account.id })}
          >
            {account.name}
          </FilterChip>
        ))}
      </div>
      <div className={movementsToolbarMovementsPage.filters}>
        <CommittedSearchField
          key={`q-${filters.q ?? ""}`}
          onCommit={(q) => onFilterChange({ q: q || undefined })}
          value={filters.q ?? ""}
        />
        <PeriodFilter
          from={filters.from}
          onChange={(period) => onFilterChange(period)}
          to={filters.to}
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
          label="Filtrar por estado"
          onValueChange={change("status")}
          options={withAll(
            "Todos los estados",
            MOVEMENT_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
          )}
          value={filters.status ?? ALL}
        />
        <FilterSelect
          label="Filtrar por fondo"
          onValueChange={change("fundId")}
          options={withAll(
            "Todos los fondos",
            lookups.funds.map((fund) => ({ value: fund.id, label: fund.name })),
          )}
          value={filters.fundId ?? ALL}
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
        {currencies.length > 1 ? (
          <FilterSelect
            label="Filtrar por moneda"
            onValueChange={change("currency")}
            options={withAll(
              "Todas las monedas",
              currencies.map((currency) => ({ value: currency, label: currency })),
            )}
            value={filters.currency ?? ALL}
          />
        ) : null}
        <AmountFilterField
          key={`min-${filters.minAmount ?? ""}`}
          label="Monto mínimo"
          onCommit={(minAmount) => onFilterChange({ minAmount })}
          value={filters.minAmount ?? ""}
        />
        <AmountFilterField
          key={`max-${filters.maxAmount ?? ""}`}
          label="Monto máximo"
          onCommit={(maxAmount) => onFilterChange({ maxAmount })}
          value={filters.maxAmount ?? ""}
        />
        <FilterChip
          active={filters.documentStatus === "pending"}
          onClick={() =>
            onFilterChange({
              documentStatus: filters.documentStatus === "pending" ? undefined : "pending",
            })
          }
        >
          Respaldo pendiente
        </FilterChip>
        {filtering ? (
          <button className={movementsToolbarMovementsPage.clear} onClick={onClear} type="button">
            <X aria-hidden="true" className={movementsToolbarMovementsPage.clearIcon} />
            Limpiar
          </button>
        ) : null}
      </div>
    </div>
  );
}
