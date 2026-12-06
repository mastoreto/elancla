"use client";

import { ExternalLink, History, Pause, PencilLine, Play, Trash2 } from "lucide-react";
import type * as React from "react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { RowIconButton, rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { EditorialHistorySheet } from "@/components/editorial/editorial-status-bar";
import { cn } from "@/lib/utils";
import { usePostRowActions } from "../../hooks/usePostRowActions";
import type { PostRowFacts } from "../../utils/post-row-facts";

const postRowActionsBlogPage = {
  container: cn("flex justify-end gap-1.5"),
  icon: cn("size-4"),
  unavailable: cn("cursor-not-allowed opacity-40 hover:bg-secondary hover:text-foreground"),
};

const UNTITLED = "artículo sin título";

interface UnavailableActionProps {
  label: string;
  reason: string;
  children: React.ReactNode;
}

/** An action that does not apply to this post: kept in place, greyed out, with the reason. */
function UnavailableAction({ label, reason, children }: UnavailableActionProps) {
  return (
    <button
      aria-label={`${label}: ${reason}`}
      className={cn(rowIconButtonClass, postRowActionsBlogPage.unavailable)}
      disabled={true}
      title={reason}
      type="button"
    >
      {children}
    </button>
  );
}

interface PostRowActionsProps {
  postId: string;
  title: string | null;
  editHref: string;
  publicUrl: string | null;
  facts: PostRowFacts;
  /** The user may pause and resume (publish permission). */
  canPublish: boolean;
  /** The user may delete posts (delete permission). */
  canDelete: boolean;
}

/** Ver, Editar, Pausar/Reanudar, Historial and Eliminar for one post of the list. */
export function PostRowActions({
  postId,
  title,
  editHref,
  publicUrl,
  facts,
  canPublish,
  canDelete,
}: PostRowActionsProps) {
  const { busy, pause, resume, remove } = usePostRowActions(postId);
  const name = title ?? UNTITLED;
  const styles = postRowActionsBlogPage;
  return (
    <div className={styles.container}>
      {publicUrl ? (
        <a
          aria-label={`Ver ${name} en el sitio`}
          className={rowIconButtonClass}
          href={publicUrl}
          rel="noopener"
          target="_blank"
          title="Ver en el sitio"
        >
          <ExternalLink aria-hidden="true" className={styles.icon} />
        </a>
      ) : (
        <UnavailableAction label="Ver en el sitio" reason="Todavía no se ve en el sitio">
          <ExternalLink aria-hidden="true" className={styles.icon} />
        </UnavailableAction>
      )}

      <RowIconButton href={editHref} label={`Editar ${name}`}>
        <PencilLine aria-hidden="true" className={styles.icon} />
      </RowIconButton>

      {canPublish && facts.canPause ? (
        <BoardConfirmDialog
          confirmLabel="Pausar"
          description="El artículo deja de verse en el sitio. Podrás reanudarlo cuando quieras."
          icon={<Pause aria-hidden="true" className={styles.icon} />}
          onConfirm={pause}
          title="Pausar artículo"
          trigger={
            <button
              aria-label={`Pausar ${name}`}
              className={rowIconButtonClass}
              disabled={busy}
              title="Pausar"
              type="button"
            >
              <Pause aria-hidden="true" className={styles.icon} />
            </button>
          }
        />
      ) : null}
      {canPublish && facts.canResume ? (
        <button
          aria-label={`Reanudar ${name}`}
          className={rowIconButtonClass}
          disabled={busy}
          onClick={resume}
          title="Reanudar"
          type="button"
        >
          <Play aria-hidden="true" className={styles.icon} />
        </button>
      ) : null}
      {canPublish && !(facts.canPause || facts.canResume) ? (
        <UnavailableAction
          label="Pausar"
          reason="Solo se pausa un artículo publicado; con una versión en curso, reanúdalo desde el editor"
        >
          <Pause aria-hidden="true" className={styles.icon} />
        </UnavailableAction>
      ) : null}

      <EditorialHistorySheet
        contentType="blog-post"
        entityId={postId}
        trigger={
          <button
            aria-label={`Historial de ${name}`}
            className={rowIconButtonClass}
            title="Historial"
            type="button"
          >
            <History aria-hidden="true" className={styles.icon} />
          </button>
        }
      />

      {canDelete && facts.canDelete ? (
        <BoardConfirmDialog
          description={`Se eliminará «${name}». Esta acción no se puede deshacer.`}
          onConfirm={remove}
          title="Eliminar artículo"
          trigger={
            <button
              aria-label={`Eliminar ${name}`}
              className={rowIconButtonClass}
              disabled={busy}
              title="Eliminar"
              type="button"
            >
              <Trash2 aria-hidden="true" className={styles.icon} />
            </button>
          }
        />
      ) : null}
      {canDelete && !facts.canDelete ? (
        <UnavailableAction
          label="Eliminar"
          reason="Ya se publicó: puedes pausarlo para sacarlo del sitio"
        >
          <Trash2 aria-hidden="true" className={styles.icon} />
        </UnavailableAction>
      ) : null}
    </div>
  );
}
