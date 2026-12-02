"use client";

import type * as React from "react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";
import { useSeriesRequest } from "../../hooks/useSeriesRequest";

interface DeleteSeriesDialogProps {
  seriesId: string;
  /** The element that opens the dialog (an icon in a row, a button in the form). */
  trigger: React.ReactNode;
  /** Runs after the series was deleted, e.g. to leave its editor. */
  onDeleted?: () => void;
}

/** Confirms and deletes a series; the API refuses while a sermon still belongs to it. */
export function DeleteSeriesDialog({ seriesId, trigger, onDeleted }: DeleteSeriesDialogProps) {
  const { run } = useSeriesRequest();

  async function remove(): Promise<void> {
    const worked = await run(
      () => sermonsApiClient.content["sermon-series"][":id"].$delete({ param: { id: seriesId } }),
      "Serie eliminada",
    );
    if (worked) onDeleted?.();
  }

  return (
    <BoardConfirmDialog
      description="Una serie con sermones no se puede borrar: muévelos a otra serie o quítales la serie primero."
      onConfirm={() => void remove()}
      title="¿Eliminar esta serie?"
      trigger={trigger}
    />
  );
}
