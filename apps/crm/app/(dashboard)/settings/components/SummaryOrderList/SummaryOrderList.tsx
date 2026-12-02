import type { SummaryItemId, SummaryWidgetKey } from "@ancla/contracts";
import { ArrowDown, ArrowUp } from "lucide-react";
import { applyLayout, DEFAULT_SUMMARY_ORDER, moveItem, neighbourOf } from "@/lib/summary";
import { cn } from "@/lib/utils";
import { SUMMARY_WIDGET_INFO } from "../../data/summary-widget-labels";

const summaryOrderListSettingsPage = {
  header: cn("mt-1 flex flex-col gap-[3px]"),
  title: cn("text-sm font-bold"),
  hint: cn("text-[13px] text-[var(--tinta-apagada)]"),
  list: cn("flex flex-col gap-1.5"),
  row: cn("flex items-center gap-2 rounded-full bg-secondary py-1 pr-1 pl-4"),
  name: cn("min-w-0 flex-1 truncate text-[13px] font-semibold"),
  button: cn(
    "inline-flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-card",
    "disabled:pointer-events-none disabled:opacity-30",
  ),
  icon: cn("size-4"),
};

interface SummaryOrderListProps {
  /** The cards the role shows. */
  widgets: readonly SummaryWidgetKey[];
  /** The saved default order; it may name cards that are switched off now. */
  order: readonly string[];
  onChange: (order: string[]) => void;
  disabled?: boolean;
}

/** The order the summary starts with for whoever holds the role. */
export function SummaryOrderList({ widgets, order, onChange, disabled }: SummaryOrderListProps) {
  const shown = applyLayout<SummaryItemId>([...widgets, "quickActions"], DEFAULT_SUMMARY_ORDER);
  const items = applyLayout(shown, order);

  function move(id: SummaryItemId, targetId: SummaryItemId): void {
    onChange(moveItem(items, [], id, targetId));
  }

  return (
    <>
      <div className={summaryOrderListSettingsPage.header}>
        <b className={summaryOrderListSettingsPage.title}>Orden por defecto</b>
        <span className={summaryOrderListSettingsPage.hint}>
          Así empieza el Resumen. Cada persona puede reordenarlo u ocultar tarjetas.
        </span>
      </div>
      <ol className={summaryOrderListSettingsPage.list}>
        {items.map((id) => {
          const label = id === "quickActions" ? "Acciones rápidas" : SUMMARY_WIDGET_INFO[id].label;
          const previous = neighbourOf(items, [], id, -1);
          const following = neighbourOf(items, [], id, 1);
          return (
            <li className={summaryOrderListSettingsPage.row} data-testid={`order-${id}`} key={id}>
              <span className={summaryOrderListSettingsPage.name}>{label}</span>
              <button
                aria-label={`Subir ${label}`}
                className={summaryOrderListSettingsPage.button}
                disabled={disabled || !previous}
                onClick={() => previous && move(id, previous)}
                type="button"
              >
                <ArrowUp aria-hidden="true" className={summaryOrderListSettingsPage.icon} />
              </button>
              <button
                aria-label={`Bajar ${label}`}
                className={summaryOrderListSettingsPage.button}
                disabled={disabled || !following}
                onClick={() => following && move(id, following)}
                type="button"
              >
                <ArrowDown aria-hidden="true" className={summaryOrderListSettingsPage.icon} />
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
