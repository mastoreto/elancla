"use client";

import { PODCAST_SHOW_HOSTS_MAX_COUNT } from "@ancla/contracts";
import { cn } from "@/lib/utils";
import type { HostOption } from "../../types";

const hostPickerPodcastsPage = {
  container: cn("flex min-w-0 flex-col gap-2"),
  legend: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  list: cn("flex flex-wrap gap-2"),
  option: cn(
    "inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
    "bg-card shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)] hover:bg-secondary",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ),
  optionSelected: cn("bg-foreground text-white shadow-none hover:bg-foreground/90"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
};

interface HostPickerProps {
  /** The people with the podcast host role. */
  options: readonly HostOption[];
  selectedIds: readonly string[];
  disabled: boolean;
  error?: string;
  onChange: (selectedIds: string[]) => void;
}

/** Toggle chips for the show's hosts: only people with the "Conductor de podcast" role are offered. */
export function HostPicker({ options, selectedIds, disabled, error, onChange }: HostPickerProps) {
  const atLimit = selectedIds.length >= PODCAST_SHOW_HOSTS_MAX_COUNT;

  function toggle(id: string): void {
    onChange(
      selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
    );
  }

  return (
    <fieldset className={hostPickerPodcastsPage.container} data-testid="show-hosts">
      <legend className={hostPickerPodcastsPage.legend}>Conductores</legend>
      {options.length === 0 ? (
        <span className={hostPickerPodcastsPage.hint}>
          No hay conductores: marca a una persona como «Conductor de podcast» en Sitio web →
          Personas.
        </span>
      ) : (
        <div className={hostPickerPodcastsPage.list}>
          {options.map(({ id, name }) => {
            const selected = selectedIds.includes(id);
            return (
              <button
                aria-pressed={selected}
                className={cn(
                  hostPickerPodcastsPage.option,
                  selected && hostPickerPodcastsPage.optionSelected,
                )}
                data-testid="show-host-option"
                disabled={disabled || (!selected && atLimit)}
                key={id}
                onClick={() => toggle(id)}
                type="button"
              >
                {name}
              </button>
            );
          })}
        </div>
      )}
      {error ? <span className={hostPickerPodcastsPage.error}>{error}</span> : null}
    </fieldset>
  );
}
