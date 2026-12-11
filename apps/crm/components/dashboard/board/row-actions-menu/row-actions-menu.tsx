"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { RowAction } from "./types";

const rowActionsMenuDashboardPage = {
  trigger: cn(
    rowIconButtonClass,
    "data-[state=open]:bg-(--granada-50)",
    "data-[state=open]:text-primary",
  ),
  triggerIcon: cn("size-4"),
  content: cn("min-w-44"),
  item: cn("gap-2.5 py-2 font-medium"),
  itemIcon: cn("size-4"),
};

interface RowActionsMenuProps {
  /** Accessible name of the ⋯ button, e.g. "Acciones de la edición 2027". */
  label: string;
  actions: readonly RowAction[];
  "data-testid"?: string;
}

/**
 * The ⋯ menu at the end of a table row. An action navigates (`href`), runs (`onSelect`) or, with
 * `confirm`, first asks in a dialog; the dialog lives outside the menu so it survives the menu
 * closing.
 */
export function RowActionsMenu({ label, actions, "data-testid": testId }: RowActionsMenuProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const confirming = actions.find((action) => action.id === confirmingId);

  if (actions.length === 0) return null;

  const select = (action: RowAction): void => {
    if (action.confirm) {
      setConfirmingId(action.id);
      return;
    }
    action.onSelect?.();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild={true}>
          <button
            aria-label={label}
            className={rowActionsMenuDashboardPage.trigger}
            data-testid={testId}
            type="button"
          >
            <Ellipsis aria-hidden="true" className={rowActionsMenuDashboardPage.triggerIcon} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={rowActionsMenuDashboardPage.content}>
          {actions.map((action) => {
            const Icon = action.icon;
            const content = (
              <>
                {Icon ? (
                  <Icon aria-hidden={true} className={rowActionsMenuDashboardPage.itemIcon} />
                ) : null}
                {action.label}
              </>
            );
            return (
              <DropdownMenuItem
                asChild={action.href !== undefined}
                className={rowActionsMenuDashboardPage.item}
                data-testid={action.testId}
                disabled={action.disabled}
                key={action.id}
                onSelect={() => select(action)}
                variant={action.destructive ? "destructive" : "default"}
              >
                {action.href === undefined ? content : <Link href={action.href}>{content}</Link>}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirming?.confirm ? (
        <BoardConfirmDialog
          confirmIcon={confirming.confirm.confirmIcon}
          confirmLabel={confirming.confirm.confirmLabel ?? confirming.label}
          description={confirming.confirm.description}
          icon={confirming.confirm.icon}
          onConfirm={() => confirming.onSelect?.()}
          onOpenChange={(open) => {
            if (!open) setConfirmingId(null);
          }}
          open={true}
          title={confirming.confirm.title}
        />
      ) : null}
    </>
  );
}
