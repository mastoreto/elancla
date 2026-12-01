"use client";

import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { useDeleteSermon } from "../../hooks/useDeleteSermon";

interface DeleteSermonButtonProps {
  sermonId: string;
}

/** Deletes a sermon that was never published, with its video link. */
export function DeleteSermonButton({ sermonId }: DeleteSermonButtonProps) {
  const { busy, remove } = useDeleteSermon(sermonId);
  return (
    <BoardConfirmDialog
      description="Se borra el sermón y su vínculo con el video. Podrás cargar el video de nuevo más adelante."
      onConfirm={() => void remove()}
      title="Eliminar sermón"
      trigger={
        <BoardButton data-testid="sermon-delete" disabled={busy} variant="ghost">
          Eliminar sermón
        </BoardButton>
      }
    />
  );
}
