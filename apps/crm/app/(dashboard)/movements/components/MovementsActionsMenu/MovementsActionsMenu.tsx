"use client";

import { ChevronDown, FileWarning, Landmark, Printer } from "lucide-react";
import Link from "next/link";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const movementsActionsMenuMovementsPage = {
  icon: cn("size-4"),
  item: cn("gap-2.5 py-2 font-medium"),
};

interface MovementsActionsMenuProps {
  /** Where the printable cash book and pending-documents list live; `null` without permission. */
  printHrefs: { ledger: string; pendingDocuments: string } | null;
  /** Opens the cash deposit form; `null` without permission, `"unavailable"` with no cash account. */
  onDeposit: (() => void) | "unavailable" | null;
}

/** The secondary actions of the cash book, in one menu so the header keeps room. */
export function MovementsActionsMenu({ printHrefs, onDeposit }: MovementsActionsMenuProps) {
  if (printHrefs === null && onDeposit === null) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild={true}>
        <BoardButton data-testid="movements-actions" variant="outline">
          Acciones
          <ChevronDown aria-hidden="true" className={movementsActionsMenuMovementsPage.icon} />
        </BoardButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {printHrefs ? (
          <>
            <DropdownMenuItem asChild={true} className={movementsActionsMenuMovementsPage.item}>
              <Link href={printHrefs.ledger} prefetch={false}>
                <Printer aria-hidden="true" className={movementsActionsMenuMovementsPage.icon} />
                Imprimir libro
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild={true} className={movementsActionsMenuMovementsPage.item}>
              <Link href={printHrefs.pendingDocuments} prefetch={false}>
                <FileWarning
                  aria-hidden="true"
                  className={movementsActionsMenuMovementsPage.icon}
                />
                Respaldos pendientes
              </Link>
            </DropdownMenuItem>
          </>
        ) : null}
        {onDeposit === null ? null : (
          <DropdownMenuItem
            className={movementsActionsMenuMovementsPage.item}
            disabled={onDeposit === "unavailable"}
            onSelect={() => typeof onDeposit === "function" && onDeposit()}
          >
            <Landmark aria-hidden="true" className={movementsActionsMenuMovementsPage.icon} />
            Depositar
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
