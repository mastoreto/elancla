"use client";

import { type ChallengeDevotionalListItemDto, PERMISSIONS } from "@ancla/contracts";
import { ExternalLink, History, Pause, PencilLine, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  BoardTableRow,
  boardTableRaisedClass,
  boardTableRowLinkClass,
} from "@/components/dashboard/board/board-table";
import { type RowAction, RowActionsMenu } from "@/components/dashboard/board/row-actions-menu";
import { EditorialStatePills } from "@/components/editorial/editorial-state-pills";
import { EditorialHistorySheet } from "@/components/editorial/editorial-status-bar";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { formatReleaseAt } from "../../../utils/formatReleaseAt";
import { useDeleteDevotional } from "../../hooks/useDeleteDevotional";
import { useDevotionalPublication } from "../../hooks/useDevotionalPublication";
import { type DevotionalActionId, devotionalRowActions } from "../../utils/devotionalRowActions";

/** Shared by the table head and every row so the columns stay aligned. */
export const DEVOTIONALS_TABLE_COLUMNS =
  "56px 116px minmax(0,2fr) minmax(0,1.3fr) minmax(0,1.4fr) 56px";
export const DEVOTIONALS_TABLE_HEADERS = [
  "Día",
  "Tipo",
  "Título",
  "Se libera",
  "Estado",
  "Acciones",
];

const KIND_LABELS = {
  article: "Artículo",
  quiz: "Cuestionario",
} satisfies Record<ChallengeDevotionalListItemDto["kind"], string>;

const devotionalRowChallengesPage = {
  day: cn("text-[15px] font-bold tabular-nums"),
  title: cn("min-w-0 truncate text-[15px] font-bold", boardTableRowLinkClass),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  muted: cn("truncate text-[13px] text-[var(--tinta-suave)]"),
  actions: cn("flex items-center sm:justify-end", boardTableRaisedClass),
  icon: cn("size-4"),
};

interface DevotionalRowProps {
  devotional: ChallengeDevotionalListItemDto;
  timezone: string;
  /** Where it is on the challenge site; null while it is not showing there. */
  siteUrl: string | null;
}

/** One day of the edition: its kind, title, release moment and state, with a ⋯ menu of actions. */
export function DevotionalRow({ devotional, timezone, siteUrl }: DevotionalRowProps) {
  const access = useAccess();
  const [historyOpen, setHistoryOpen] = useState(false);
  const publication = useDevotionalPublication(devotional.id);
  const deletion = useDeleteDevotional(devotional.id);
  const canEdit = can(access, PERMISSIONS.challenges.edit);
  const title = devotional.title ?? "Sin título";
  const icon = <Pause aria-hidden="true" className={devotionalRowChallengesPage.icon} />;

  const actionsById: Record<DevotionalActionId, RowAction> = {
    edit: {
      id: "edit",
      label: canEdit ? "Editar" : "Ver",
      icon: PencilLine,
      href: getChurchRoutePath("challenges", "content", devotional.id),
      testId: "challenge-devotional-edit",
    },
    "view-site": {
      id: "view-site",
      label: "Ver en el sitio",
      icon: ExternalLink,
      onSelect: () => window.open(siteUrl ?? "", "_blank", "noopener"),
      testId: "challenge-devotional-view-site",
    },
    pause: {
      id: "pause",
      label: "Pausar",
      icon: Pause,
      disabled: publication.busy,
      testId: "challenge-devotional-pause",
      onSelect: publication.pause,
      confirm: {
        title: "Pausar el devocional",
        description: "Deja de verse en el sitio. Podrás reanudarlo cuando quieras.",
        icon,
        confirmIcon: icon,
      },
    },
    resume: {
      id: "resume",
      label: "Reanudar",
      icon: Play,
      disabled: publication.busy,
      testId: "challenge-devotional-resume",
      onSelect: publication.resume,
    },
    history: {
      id: "history",
      label: "Historial",
      icon: History,
      testId: "challenge-devotional-history",
      onSelect: () => setHistoryOpen(true),
    },
    delete: {
      id: "delete",
      label: "Eliminar",
      icon: Trash2,
      destructive: true,
      testId: "challenge-devotional-delete",
      onSelect: () => void deletion.remove(),
      confirm: {
        title: "Eliminar el devocional",
        description: `Se eliminará «${title}». Esta acción no se puede deshacer.`,
      },
    },
  };
  const actions = devotionalRowActions(
    devotional,
    {
      canPublish: can(access, PERMISSIONS.challenges.publish),
      canDelete: can(access, PERMISSIONS.challenges.delete),
    },
    siteUrl !== null,
  ).map((id) => actionsById[id]);

  return (
    <BoardTableRow columns={DEVOTIONALS_TABLE_COLUMNS} data-testid="challenge-devotional-row">
      <span className={devotionalRowChallengesPage.day}>{devotional.day ?? "—"}</span>
      <span className={devotionalRowChallengesPage.muted} data-testid="challenge-devotional-kind">
        {KIND_LABELS[devotional.kind]}
      </span>
      <Link
        className={cn(
          devotionalRowChallengesPage.title,
          !devotional.title && devotionalRowChallengesPage.untitled,
        )}
        href={getChurchRoutePath("challenges", "content", devotional.id)}
      >
        {title}
      </Link>
      <span className={devotionalRowChallengesPage.muted}>
        {formatReleaseAt(devotional.releaseAt, timezone)}
      </span>
      <EditorialStatePills live={devotional.live} working={devotional.working} />
      <div className={devotionalRowChallengesPage.actions}>
        <RowActionsMenu
          actions={actions}
          data-testid="challenge-devotional-actions"
          label={`Acciones de ${title}`}
        />
      </div>
      <EditorialHistorySheet
        contentType="challenge-devotional"
        entityId={devotional.id}
        onOpenChange={setHistoryOpen}
        open={historyOpen}
      />
    </BoardTableRow>
  );
}
