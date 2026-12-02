"use client";

import type * as React from "react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { podcastsApiClient } from "@/lib/api/podcastsApiClient";
import { useShowRequest } from "../../hooks/useShowRequest";

interface DeleteShowDialogProps {
  showId: string;
  /** The element that opens the dialog. */
  trigger: React.ReactNode;
  /** Runs after the show was deleted, e.g. to leave its editor. */
  onDeleted?: () => void;
}

/** Confirms and deletes a show; the API refuses while it still has episodes (`show_in_use`). */
export function DeleteShowDialog({ showId, trigger, onDeleted }: DeleteShowDialogProps) {
  const { run } = useShowRequest();

  async function remove(): Promise<void> {
    const worked = await run(
      () => podcastsApiClient.content.podcasts.shows[":id"].$delete({ param: { id: showId } }),
      "Programa eliminado",
    );
    if (worked) onDeleted?.();
  }

  return (
    <BoardConfirmDialog
      description="Un programa con episodios no se puede borrar: elimina sus episodios primero."
      onConfirm={() => void remove()}
      title="¿Eliminar este programa?"
      trigger={trigger}
    />
  );
}
