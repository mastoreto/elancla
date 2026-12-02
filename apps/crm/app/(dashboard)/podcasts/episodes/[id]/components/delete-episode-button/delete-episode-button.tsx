"use client";

import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { useDeleteEpisode } from "../../hooks/useDeleteEpisode";

interface DeleteEpisodeButtonProps {
  episodeId: string;
}

/** Deletes an episode that was never published, with its links. */
export function DeleteEpisodeButton({ episodeId }: DeleteEpisodeButtonProps) {
  const { busy, remove } = useDeleteEpisode(episodeId);
  return (
    <BoardConfirmDialog
      description="Se borra el episodio y sus enlaces. Podrás cargar el video de nuevo más adelante."
      onConfirm={() => void remove()}
      title="Eliminar episodio"
      trigger={
        <BoardButton data-testid="episode-delete" disabled={busy} variant="ghost">
          Eliminar episodio
        </BoardButton>
      }
    />
  );
}
