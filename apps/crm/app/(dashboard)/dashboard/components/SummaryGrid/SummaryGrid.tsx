"use client";

import type { SummaryItemId, SummaryLayoutDto } from "@ancla/contracts";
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
import { cn } from "@/lib/utils";
import type { SummaryItem } from "../../types";
import { applyLayout } from "../../utils/applyLayout";
import { moveItem, neighbourOf } from "../../utils/moveItem";
import { SummaryGridItem } from "./components/SummaryGridItem";

/** Pixels a pointer travels before a press on the handle counts as a drag. */
const DRAG_THRESHOLD = 4;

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

  const { order: savedOrder, locked } = draft ?? saved;
  const order = applyLayout(
    items.map((item) => item.id),
    savedOrder,
  );
  const byId = new Map(items.map((item) => [item.id, item]));
  const editing = draft !== null;

  function move(id: SummaryItemId, targetId: SummaryItemId): void {
    setDraft({ order: moveItem(order, locked, id, targetId), locked });
  }

  function toggleLock(id: SummaryItemId): void {
    const next = locked.includes(id) ? locked.filter((item) => item !== id) : [...locked, id];
    setDraft({ order, locked: next });
  }

  function onDragEnd({ active, over }: DragEndEvent): void {
    if (over) move(active.id as SummaryItemId, over.id as SummaryItemId);
  }

  async function save(): Promise<void> {
    if (!draft) return;
    // An empty draft is the reset: it stays empty so the default order applies again.
    const next = draft.order.length === 0 ? draft : { order, locked };
    setIsSaving(true);
    const response = await apiClient.me["summary-layout"].$put({
      json: next as { order: SummaryItemId[]; locked: SummaryItemId[] },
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
      {canCustomize && items.length > 1 ? (
        <div className={summaryGridDashboardPage.actions}>
          {editing ? (
            <>
              <p className={summaryGridDashboardPage.hint}>
                Arrastrá las tarjetas o usá las flechas. Las fijadas no se mueven.
              </p>
              <BoardButton onClick={() => setDraft({ order: [], locked: [] })} size="sm">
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
            <BoardButton onClick={() => setDraft({ order, locked })} size="sm">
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
            const previous = neighbourOf(order, locked, id, -1);
            const following = neighbourOf(order, locked, id, 1);
            return (
              <SummaryGridItem
                editing={editing}
                item={item}
                key={id}
                locked={locked.includes(id)}
                onMoveBack={previous ? () => move(id, previous) : undefined}
                onMoveForward={following ? () => move(id, following) : undefined}
                onToggleLock={() => toggleLock(id)}
              />
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}
