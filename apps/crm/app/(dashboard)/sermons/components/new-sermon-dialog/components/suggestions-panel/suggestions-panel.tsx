"use client";

import { cn } from "@/lib/utils";
import { formatPlatformDate } from "../../../../utils/formatPlatformDate";
import { useChannelSuggestions } from "../../hooks/useChannelSuggestions";

const suggestionsPanelSermonsPage = {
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
  /** Fills the video field with the chosen video; it creates nothing. */
  onSelect: (externalId: string) => void;
}

/** The latest uploads of the channel that are not loaded yet, to pick from instead of pasting. */
export function SuggestionsPanel({ onSelect }: SuggestionsPanelProps) {
  const suggestions = useChannelSuggestions();

  return (
    <div className={suggestionsPanelSermonsPage.container} data-testid="sermon-suggestions">
      <span className={suggestionsPanelSermonsPage.label}>Videos recientes del canal</span>
      {suggestions.status === "loading" ? (
        <span className={suggestionsPanelSermonsPage.note}>Cargando…</span>
      ) : null}
      {suggestions.status === "error" ? (
        <span className={suggestionsPanelSermonsPage.note}>{suggestions.message}</span>
      ) : null}
      {suggestions.status === "ready" && suggestions.items.length === 0 ? (
        <span className={suggestionsPanelSermonsPage.note}>No hay videos nuevos por cargar.</span>
      ) : null}
      {suggestions.status === "ready" && suggestions.items.length > 0 ? (
        <div className={suggestionsPanelSermonsPage.list}>
          {suggestions.items.map((item) => (
            <button
              className={suggestionsPanelSermonsPage.item}
              data-testid="sermon-suggestion"
              key={item.externalId}
              onClick={() => onSelect(item.externalId)}
              type="button"
            >
              <span className={suggestionsPanelSermonsPage.itemTitle}>{item.title}</span>
              <span className={suggestionsPanelSermonsPage.itemDate}>
                {formatPlatformDate(item.publishedAt)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
