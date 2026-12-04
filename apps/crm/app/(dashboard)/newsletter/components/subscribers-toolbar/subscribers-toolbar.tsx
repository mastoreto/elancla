"use client";

import { NEWSLETTER_SUBSCRIBER_STATUSES } from "@ancla/contracts";
import { FilterSelect, type FilterSelectOption } from "@/components/dashboard/board/filter-select";
import { SearchField } from "@/components/dashboard/board/search-field";
import { cn } from "@/lib/utils";
import type { SubscriberFilters, SubscriberStatusFilter } from "../../types";
import { subscriberStatusLabel } from "../../utils/subscriberStatus";

const ALL = "__all__";

const subscribersToolbarNewsletterPage = {
  container: cn("flex flex-wrap items-center gap-2.5"),
  search: cn("w-full sm:w-[300px]"),
};

const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: ALL, label: "Estado: todos" },
  ...NEWSLETTER_SUBSCRIBER_STATUSES.map((status) => ({
    value: status,
    label: subscriberStatusLabel(status),
  })),
];

interface SubscribersToolbarProps {
  filters: SubscriberFilters;
  onFiltersChange: (filters: SubscriberFilters) => void;
}

/** Search by email plus a state select. */
export function SubscribersToolbar({ filters, onFiltersChange }: SubscribersToolbarProps) {
  return (
    <div className={subscribersToolbarNewsletterPage.container}>
      <SearchField
        aria-label="Buscar suscriptor"
        className={subscribersToolbarNewsletterPage.search}
        data-testid="subscriber-search"
        onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        placeholder="Buscar por correo…"
        showShortcut={false}
        value={filters.search}
      />
      <FilterSelect
        label="Estado"
        onValueChange={(value) =>
          onFiltersChange({
            ...filters,
            status: value === ALL ? "all" : (value as SubscriberStatusFilter),
          })
        }
        options={STATUS_OPTIONS}
        value={filters.status === "all" ? ALL : filters.status}
      />
    </div>
  );
}
