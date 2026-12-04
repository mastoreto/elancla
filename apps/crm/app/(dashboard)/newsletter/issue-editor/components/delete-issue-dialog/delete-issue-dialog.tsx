"use client";

import type * as React from "react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";

interface DeleteIssueDialogProps {
  /** The element that opens the dialog. */
  trigger: React.ReactNode;
  onConfirm: () => void;
}

/** Confirms deleting a draft; a sent issue is history and never reaches this dialog. */
export function DeleteIssueDialog({ trigger, onConfirm }: DeleteIssueDialogProps) {
  return (
    <BoardConfirmDialog
      description="El borrador se elimina con sus textos en todos los idiomas. No se puede deshacer."
      onConfirm={onConfirm}
      title="¿Eliminar este borrador?"
      trigger={trigger}
    />
  );
}
