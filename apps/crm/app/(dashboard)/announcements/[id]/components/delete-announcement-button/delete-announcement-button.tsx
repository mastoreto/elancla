"use client";

import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { useDeleteAnnouncement } from "../../hooks/useDeleteAnnouncement";

interface DeleteAnnouncementButtonProps {
  announcementId: string;
}

/** Deletes an announcement that was never published. */
export function DeleteAnnouncementButton({ announcementId }: DeleteAnnouncementButtonProps) {
  const { busy, remove } = useDeleteAnnouncement(announcementId);
  return (
    <BoardConfirmDialog
      description="Se borra el aviso y todo lo que escribiste en él. No se puede deshacer."
      onConfirm={() => void remove()}
      title="Eliminar aviso"
      trigger={
        <BoardButton data-testid="announcement-delete" disabled={busy} variant="ghost">
          Eliminar aviso
        </BoardButton>
      }
    />
  );
}
