"use client";

import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { cn } from "@/lib/utils";
import { useChannelSuggestions } from "../../hooks/useChannelSuggestions";

const suggestionsPanelDashboardPage = {
  container: cn("flex flex-col gap-1.5"),
  label: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  list: cn("flex max-h-40 flex-col gap-0.5 overflow-y-auto rounded-[18px] bg-secondary p-1.5"),
  item: cn(
    "flex items-baseline justify-between gap-3 rounded-xl px-3 py-1.5 text-left text-[13px]",
    "transition-colors hover:bg-card focus-visible:bg-card",
  ),
  itemTitle: cn("truncate font-semibold"),
  itemDate: cn("shrink-0 text-xs text-[var(--tinta-apagada)]"),
  note: cn("text-xs text-[var(--tinta-apagada)]"),
};

interface SuggestionsPanelProps {
  /** Prefix of the `data-testid`s (`sermon`, `episode`). */
  testIdPrefix: string;
  /** Fills the video field with the chosen video; it creates nothing. */
  onSelect: (externalId: string) => void;
}

/** The latest uploads of the channel that are not loaded yet, to pick from instead of pasting. */
export function SuggestionsPanel({ testIdPrefix, onSelect }: SuggestionsPanelProps) {
  const suggestions = useChannelSuggestions();

  return (
    <div
      className={suggestionsPanelDashboardPage.container}
      data-testid={`${testIdPrefix}-suggestions`}
    >
      <span className={suggestionsPanelDashboardPage.label}>Videos recientes del canal</span>
      {suggestions.status === "loading" ? (
        <span className={suggestionsPanelDashboardPage.note}>Cargando…</span>
      ) : null}
      {suggestions.status === "error" ? (
        <span className={suggestionsPanelDashboardPage.note}>{suggestions.message}</span>
      ) : null}
      {suggestions.status === "ready" && suggestions.items.length === 0 ? (
        <span className={suggestionsPanelDashboardPage.note}>No hay videos nuevos por cargar.</span>
      ) : null}
      {suggestions.status === "ready" && suggestions.items.length > 0 ? (
        <div className={suggestionsPanelDashboardPage.list}>
          {suggestions.items.map((item) => (
            <button
              className={suggestionsPanelDashboardPage.item}
              data-testid={`${testIdPrefix}-suggestion`}
              key={item.externalId}
              onClick={() => onSelect(item.externalId)}
              type="button"
            >
              <span className={suggestionsPanelDashboardPage.itemTitle}>{item.title}</span>
              <span className={suggestionsPanelDashboardPage.itemDate}>
                {formatPlatformDate(item.publishedAt)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
