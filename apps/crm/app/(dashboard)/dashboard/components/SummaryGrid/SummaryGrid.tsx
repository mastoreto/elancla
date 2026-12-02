"use client";

import {
  SUMMARY_WIDGETS,
  type SummaryItemId,
  type SummaryLayoutDto,
  type SummaryWidget,
} from "@ancla/contracts";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Check, LayoutGrid, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { apiClient } from "@/lib/api/apiClient";
import { applyLayout, moveItem, neighbourOf } from "@/lib/summary";
import { cn } from "@/lib/utils";
import type { SummaryItem } from "../../types";
import { SummaryGridItem } from "./components/SummaryGridItem";

/** Pixels a pointer travels before a press on the handle counts as a drag. */
const DRAG_THRESHOLD = 4;

/** The cards a role cannot switch off cannot be hidden by the person either. */
const ALWAYS_SHOWN = new Set<string>(
  SUMMARY_WIDGETS.filter((widget: SummaryWidget) => widget.fixed).map((widget) => widget.key),
);

/** What "reset" saves: nothing of the person's own, so the default of their roles applies. */
const RESET_LAYOUT: SummaryLayoutDto = { order: [], locked: [], hidden: [] };

const summaryGridDashboardPage = {
  container: cn("flex flex-col gap-3"),
  actions: cn("flex flex-wrap items-center justify-end gap-2"),
  hint: cn("w-full text-[13px] sm:w-auto sm:flex-1", "text-[var(--tinta-suave)]"),
  grid: cn(
    "grid grid-flow-row-dense grid-cols-1 items-start gap-[18px] md:grid-cols-2 xl:grid-cols-3",
  ),
  icon: cn("size-4"),
};

interface SummaryGridProps {
  /** In the default order. */
  items: SummaryItem[];
  layout: SummaryLayoutDto;
  /** False when there is nowhere to save it (no session, or an admin previewing a role). */
  canCustomize: boolean;
}

export function SummaryGrid({ items, layout, canCustomize }: SummaryGridProps) {
  const [saved, setSaved] = useState(layout);
  const [draft, setDraft] = useState<SummaryLayoutDto | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_THRESHOLD } }),
  );

  const { order: savedOrder, locked, hidden } = draft ?? saved;
  const order = applyLayout(
    items.map((item) => item.id),
    savedOrder,
  );
  const byId = new Map(items.map((item) => [item.id, item]));
  const editing = draft !== null;

  function change(patch: Partial<SummaryLayoutDto>): void {
    setDraft({ order, locked, hidden, ...patch });
  }

  function toggle(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  }

  function move(id: SummaryItemId, targetId: SummaryItemId): void {
    change({ order: moveItem(order, locked, id, targetId) });
  }

  function onDragEnd({ active, over }: DragEndEvent): void {
    if (over) move(active.id as SummaryItemId, over.id as SummaryItemId);
  }

  async function save(): Promise<void> {
    if (!draft) return;
    // An empty order is the reset: it stays empty so the default order applies again.
    const next = draft.order.length === 0 ? draft : { order, locked, hidden };
    setIsSaving(true);
    const response = await apiClient.me["summary-layout"].$put({
      json: next as Record<keyof SummaryLayoutDto, SummaryItemId[]>,
    });
    setIsSaving(false);
    if (!response.ok) {
      toast.error("No pudimos guardar el orden. Probá de nuevo.");
      return;
    }
    setSaved(next);
    setDraft(null);
  }

  return (
    <div className={summaryGridDashboardPage.container}>
      {canCustomize && items.length > 0 ? (
        <div className={summaryGridDashboardPage.actions}>
          {editing ? (
            <>
              <p className={summaryGridDashboardPage.hint}>
                Arrastrá las tarjetas o usá las flechas. Las fijadas no se mueven y las ocultas no
                se ven.
              </p>
              <BoardButton onClick={() => setDraft(RESET_LAYOUT)} size="sm">
                <RotateCcw aria-hidden="true" className={summaryGridDashboardPage.icon} />
                Restablecer
              </BoardButton>
              <BoardButton onClick={() => setDraft(null)} size="sm" variant="ghost">
                Cancelar
              </BoardButton>
              <BoardButton
                disabled={isSaving}
                onClick={() => void save()}
                size="sm"
                variant="primary"
              >
                <Check aria-hidden="true" className={summaryGridDashboardPage.icon} />
                Guardar
              </BoardButton>
            </>
          ) : (
            <BoardButton onClick={() => setDraft({ order, locked, hidden })} size="sm">
              <LayoutGrid aria-hidden="true" className={summaryGridDashboardPage.icon} />
              Organizar
            </BoardButton>
          )}
        </div>
      ) : null}
      {/* A fixed id keeps the server and client markup equal. */}
      <DndContext
        collisionDetection={pointerWithin}
        id="summary-grid"
        onDragEnd={onDragEnd}
        sensors={sensors}
      >
        <div className={summaryGridDashboardPage.grid}>
          {order.map((id) => {
            const item = byId.get(id) as SummaryItem;
            const isHidden = hidden.includes(id) && !ALWAYS_SHOWN.has(id);
            if (isHidden && !editing) return null;
            const previous = neighbourOf(order, locked, id, -1);
            const following = neighbourOf(order, locked, id, 1);
            return (
              <SummaryGridItem
                editing={editing}
                hidden={isHidden}
                item={item}
                key={id}
                locked={locked.includes(id)}
                onMoveBack={previous ? () => move(id, previous) : undefined}
                onMoveForward={following ? () => move(id, following) : undefined}
                onToggleHidden={
                  ALWAYS_SHOWN.has(id) ? undefined : () => change({ hidden: toggle(hidden, id) })
                }
                onToggleLock={() => change({ locked: toggle(locked, id) })}
              />
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}
