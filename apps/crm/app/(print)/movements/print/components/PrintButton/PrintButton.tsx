"use client";

import { Printer } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { cn } from "@/lib/utils";

const printButtonMovementsPrint = {
  icon: cn("size-4"),
};

/** Opens the browser's print dialog: the page itself is the document. */
export function PrintButton() {
  return (
    <BoardButton onClick={() => window.print()} variant="primary">
      <Printer aria-hidden="true" className={printButtonMovementsPrint.icon} />
      Imprimir
    </BoardButton>
  );
}
