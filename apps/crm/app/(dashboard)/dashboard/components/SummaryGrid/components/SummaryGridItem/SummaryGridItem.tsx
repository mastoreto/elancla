"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Lock, LockOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SummaryItem, SummaryItemSize } from "../../../../types";

const SIZES = {
  single: cn(""),
  wide: cn("md:col-span-2 xl:row-span-3"),
  full: cn("md:col-span-2 xl:col-span-3"),
} satisfies Record<SummaryItemSize, string>;

const summaryGridItemDashboardPage = {
  // A card that rendered nothing (nothing pending, no permission) takes no cell.
  container: cn("min-w-0 has-[>[data-slot=body]:empty]:hidden"),
  editing: cn("rounded-[30px] outline-2 outline-offset-4 outline-dashed outline-black/15"),
  locked: cn("outline-solid outline-primary/50"),
  over: cn("outline-primary"),
  dragging: cn("relative z-20 opacity-80"),
  toolbar: cn("mb-2 flex items-center gap-1.5 rounded-full bg-card p-1 shadow-(--sombra)"),
  name: cn("min-w-0 flex-1 truncate text-xs font-bold"),
  button: cn(
    "inline-flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-secondary",
    "disabled:pointer-events-none disabled:opacity-30",
  ),
  handle: cn("cursor-grab touch-none active:cursor-grabbing"),
  pressed: cn("bg-primary text-white hover:bg-primary"),
  icon: cn("size-4"),
  body: cn("flex flex-col"),
  hidden: cn("opacity-35"),
};

interface SummaryGridItemProps {
  item: SummaryItem;
  editing: boolean;
  locked: boolean;
  hidden: boolean;
  onToggleLock: () => void;
  /** `undefined` for the cards that are always shown. */
  onToggleHidden?: () => void;
  /** `undefined` when there is nowhere to move in that direction. */
  onMoveBack?: () => void;
  onMoveForward?: () => void;
}

export function SummaryGridItem({
  item,
  editing,
  locked,
  hidden,
  onToggleLock,
  onToggleHidden,
  onMoveBack,
  onMoveForward,
}: SummaryGridItemProps) {
  const disabled = !editing || locked;
  const draggable = useDraggable({ id: item.id, disabled });
  const droppable = useDroppable({ id: item.id, disabled });
  const { transform, isDragging } = draggable;
  const LockIcon = locked ? Lock : LockOpen;
  const VisibilityIcon = hidden ? EyeOff : Eye;

  return (
    <div
      className={cn(
        summaryGridItemDashboardPage.container,
        SIZES[item.size],
        editing && summaryGridItemDashboardPage.editing,
        editing && locked && summaryGridItemDashboardPage.locked,
        droppable.isOver && !isDragging && summaryGridItemDashboardPage.over,
        isDragging && summaryGridItemDashboardPage.dragging,
      )}
      data-testid={`summary-item-${item.id}`}
      ref={(node) => {
        draggable.setNodeRef(node);
        droppable.setNodeRef(node);
      }}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : {}}
    >
      {editing ? (
        <div className={summaryGridItemDashboardPage.toolbar}>
          <button
            aria-label={`Arrastrar ${item.label}`}
            className={cn(summaryGridItemDashboardPage.button, summaryGridItemDashboardPage.handle)}
            disabled={locked}
            type="button"
            {...draggable.listeners}
          >
            <GripVertical aria-hidden="true" className={summaryGridItemDashboardPage.icon} />
          </button>
          <span className={summaryGridItemDashboardPage.name}>{item.label}</span>
          <button
            aria-label={`Mover ${item.label} antes`}
            className={summaryGridItemDashboardPage.button}
            disabled={!onMoveBack}
            onClick={onMoveBack}
            type="button"
          >
            <ArrowUp aria-hidden="true" className={summaryGridItemDashboardPage.icon} />
          </button>
          <button
            aria-label={`Mover ${item.label} después`}
            className={summaryGridItemDashboardPage.button}
            disabled={!onMoveForward}
            onClick={onMoveForward}
            type="button"
          >
            <ArrowDown aria-hidden="true" className={summaryGridItemDashboardPage.icon} />
          </button>
          {onToggleHidden ? (
            <button
              aria-label={`Ocultar ${item.label}`}
              aria-pressed={hidden}
              className={cn(
                summaryGridItemDashboardPage.button,
                hidden && summaryGridItemDashboardPage.pressed,
              )}
              onClick={onToggleHidden}
              type="button"
            >
              <VisibilityIcon aria-hidden="true" className={summaryGridItemDashboardPage.icon} />
            </button>
          ) : null}
          <button
            aria-label={`Fijar ${item.label}`}
            aria-pressed={locked}
            className={cn(
              summaryGridItemDashboardPage.button,
              locked && summaryGridItemDashboardPage.pressed,
            )}
            onClick={onToggleLock}
            type="button"
          >
            <LockIcon aria-hidden="true" className={summaryGridItemDashboardPage.icon} />
          </button>
        </div>
      ) : null}
      {/* Links inside a card must not be followed while arranging. */}
      <div
        className={cn(
          summaryGridItemDashboardPage.body,
          hidden && summaryGridItemDashboardPage.hidden,
        )}
        data-slot="body"
        inert={editing}
      >
        {item.node}
      </div>
    </div>
  );
}
