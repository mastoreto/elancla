"use client";

import type { ChallengeParticipantListItemDto } from "@ancla/contracts";
import { Trash2 } from "lucide-react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { formatShortDate } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { useDeleteParticipant } from "../../hooks/useDeleteParticipant";

/** Shared by the table head and every row so the columns stay aligned. */
export const PARTICIPANTS_TABLE_COLUMNS = "minmax(0,2.4fr) 110px 110px 120px 60px";
export const PARTICIPANTS_TABLE_HEADERS = [
  "Correo · Nombre",
  "Registro",
  "Última visita",
  "Avance",
  "",
];

const participantRowChallengesPage = {
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  email: cn("truncate text-[15px] font-bold"),
  name: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  date: cn("text-[13px] text-[var(--tinta-suave)]"),
  actions: cn("flex items-center sm:justify-end"),
  icon: cn("size-4"),
};

const day = (isoDateTime: string): string => formatShortDate(isoDateTime.slice(0, 10));

interface ParticipantRowProps {
  participant: ChallengeParticipantListItemDto;
  canDelete: boolean;
}

/** A registered participant: who, since when, how far they got and the erasure the role may do. */
export function ParticipantRow({ participant, canDelete }: ParticipantRowProps) {
  const { busy, remove } = useDeleteParticipant();

  return (
    <BoardTableRow columns={PARTICIPANTS_TABLE_COLUMNS} data-testid="challenge-participant-row">
      <div className={participantRowChallengesPage.main}>
        <span className={participantRowChallengesPage.email}>{participant.email}</span>
        {participant.displayName ? (
          <span className={participantRowChallengesPage.name}>{participant.displayName}</span>
        ) : null}
      </div>
      <span className={participantRowChallengesPage.date}>{day(participant.registeredAt)}</span>
      <span className={participantRowChallengesPage.date}>{day(participant.lastSeenAt)}</span>
      <span>
        <StatusPill tone={participant.completed ? "green" : "ink"}>
          {participant.completed
            ? "Completó"
            : `${participant.daysRead} ${participant.daysRead === 1 ? "día" : "días"}`}
        </StatusPill>
      </span>
      <div className={participantRowChallengesPage.actions}>
        {canDelete ? (
          <BoardConfirmDialog
            description={`Se borrarán ${participant.email}, su avance, sus dispositivos y sus recordatorios. No se puede deshacer.`}
            notice="Es una supresión definitiva (Ley 18.331): úsala cuando la persona pide la baja de su cuenta."
            onConfirm={() => void remove(participant.id)}
            title="¿Eliminar a este participante?"
            trigger={
              <button
                aria-label={`Eliminar a ${participant.email}`}
                className={rowIconButtonClass}
                data-testid="challenge-participant-delete"
                disabled={busy}
                type="button"
              >
                <Trash2 aria-hidden="true" className={participantRowChallengesPage.icon} />
              </button>
            }
          />
        ) : null}
      </div>
    </BoardTableRow>
  );
}
