"use client";

import { type ChallengeEditionDto, PERMISSIONS } from "@ancla/contracts";
import { CalendarPlus, Eye, Pause, PencilLine, Play, Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { type RowAction, RowActionsMenu } from "@/components/dashboard/board/row-actions-menu";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { EDITION_STATUS_PILL } from "../../../utils/editionStatus";
import { formatEditionPeriod } from "../../../utils/formatEditionPeriod";
import { useActivateEdition } from "../../hooks/useActivateEdition";
import { useDeleteEdition } from "../../hooks/useDeleteEdition";
import { type EditionActionId, editionRowActions } from "../../utils/editionRowActions";
import { ExtendEditionDialog } from "../extend-edition-dialog";

/** Shared by the table head and every row so the columns stay aligned. */
export const EDITIONS_TABLE_COLUMNS = "70px minmax(0,2fr) minmax(0,1.6fr) 120px 56px";
export const EDITIONS_TABLE_HEADERS = ["Año", "Libro", "Período", "Estado", "Acciones"];

const editionRowChallengesPage = {
  year: cn("text-[15px] font-bold tabular-nums"),
  title: cn("min-w-0 truncate text-[15px] font-bold"),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  muted: cn("truncate text-[13px] text-[var(--tinta-suave)]"),
  actions: cn("flex items-center sm:justify-end"),
  icon: cn("size-4"),
};

interface EditionRowProps {
  edition: ChallengeEditionDto;
  defaultLocale: string;
}

/** One edition: its year, book, period and state, with what can be done to it in a ⋯ menu. */
export function EditionRow({ edition, defaultLocale }: EditionRowProps) {
  const access = useAccess();
  const [extending, setExtending] = useState(false);
  const activation = useActivateEdition();
  const deletion = useDeleteEdition();
  const title = edition.translations[defaultLocale]?.title;
  const pill = EDITION_STATUS_PILL[edition.status];
  const icon = <Power aria-hidden="true" className={editionRowChallengesPage.icon} />;

  const actionsById: Record<EditionActionId, RowAction> = {
    view: {
      id: "view",
      label: "Ver",
      icon: Eye,
      href: `${getChurchRoutePath("challenges")}?edicion=${edition.year}`,
      testId: "challenge-edition-view",
    },
    edit: {
      id: "edit",
      label: "Editar",
      icon: PencilLine,
      href: getChurchRoutePath("challenges", "editions", edition.id),
      testId: "challenge-edition-edit",
    },
    activate: {
      id: "activate",
      label: "Activar",
      icon: Power,
      testId: "challenge-edition-activate",
      onSelect: () => void activation.activate(edition.id),
      confirm: {
        title: "Activar la edición",
        description:
          "El sitio del desafío mostrará esta edición y dejará de mostrar la que esté activa.",
        icon,
        confirmIcon: icon,
      },
    },
    pause: {
      id: "pause",
      label: "Pausar",
      icon: Pause,
      testId: "challenge-edition-pause",
      onSelect: () => void activation.activate(null),
      confirm: {
        title: "Pausar la edición",
        description:
          "El sitio del desafío mostrará “pronto” hasta que la reanudes. No se pierde nada.",
        icon: <Pause aria-hidden="true" className={editionRowChallengesPage.icon} />,
        confirmIcon: <Pause aria-hidden="true" className={editionRowChallengesPage.icon} />,
      },
    },
    resume: {
      id: "resume",
      label: "Reanudar",
      icon: Play,
      testId: "challenge-edition-resume",
      onSelect: () => void activation.activate(edition.id),
      confirm: {
        title: "Reanudar la edición",
        description:
          "El sitio del desafío volverá a mostrar esta edición y dejará de mostrar la que esté activa.",
        icon: <Play aria-hidden="true" className={editionRowChallengesPage.icon} />,
        confirmIcon: <Play aria-hidden="true" className={editionRowChallengesPage.icon} />,
      },
    },
    extend: {
      id: "extend",
      label: "Extender",
      icon: CalendarPlus,
      testId: "challenge-edition-extend",
      onSelect: () => setExtending(true),
    },
    delete: {
      id: "delete",
      label: "Eliminar",
      icon: Trash2,
      destructive: true,
      testId: "challenge-edition-delete",
      onSelect: () => void deletion.remove(edition.id),
      confirm: {
        title: "Eliminar la edición",
        description:
          "La edición se borra para siempre. Solo se puede borrar una edición sin contenido.",
      },
    },
  };
  const actions = editionRowActions(edition, {
    canEdit: can(access, PERMISSIONS.challenges.edit),
    canPublish: can(access, PERMISSIONS.challenges.publish),
    canDelete: can(access, PERMISSIONS.challenges.delete),
  }).map((id) => actionsById[id]);

  return (
    <BoardTableRow columns={EDITIONS_TABLE_COLUMNS} data-testid="challenge-edition-row">
      <span className={editionRowChallengesPage.year}>{edition.year}</span>
      <span
        className={cn(editionRowChallengesPage.title, !title && editionRowChallengesPage.untitled)}
      >
        {title ?? "Sin título"}
      </span>
      <span className={editionRowChallengesPage.muted}>
        {formatEditionPeriod(edition.startsOn, edition.endsOn)}
      </span>
      <span>
        <StatusPill data-testid="challenge-edition-status" tone={pill.tone}>
          {pill.label}
        </StatusPill>
      </span>
      <div className={editionRowChallengesPage.actions}>
        <RowActionsMenu
          actions={actions}
          data-testid="challenge-edition-actions"
          label={`Acciones de la edición ${edition.year}`}
        />
      </div>
      {can(access, PERMISSIONS.challenges.edit) ? (
        <ExtendEditionDialog edition={edition} onOpenChange={setExtending} open={extending} />
      ) : null}
    </BoardTableRow>
  );
}
