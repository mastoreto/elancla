"use client";

import { type ChallengeParticipantListItemDto, PERMISSIONS } from "@ancla/contracts";
import { useState } from "react";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { SearchField } from "@/components/dashboard/board/search-field";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { filterParticipants } from "../../utils/filterParticipants";
import {
  PARTICIPANTS_TABLE_COLUMNS,
  PARTICIPANTS_TABLE_HEADERS,
  ParticipantRow,
} from "../participant-row";

const participantsTabChallengesPage = {
  container: cn("flex flex-col gap-3.5"),
  toolbar: cn("flex flex-wrap items-center gap-3"),
  note: cn("min-w-60 flex-1 text-[13px] leading-normal text-[var(--tinta-apagada)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ParticipantsTabProps {
  participants: readonly ChallengeParticipantListItemDto[];
}

/** The people who registered with their email (D-62); anonymous ones only count in the totals. */
export function ParticipantsTab({ participants }: ParticipantsTabProps) {
  const access = useAccess();
  const [search, setSearch] = useState("");
  const shown = filterParticipants(participants, search);
  const canDelete = can(access, PERMISSIONS.challengeParticipants.delete);

  return (
    <div className={participantsTabChallengesPage.container}>
      <div className={participantsTabChallengesPage.toolbar}>
        <SearchField
          aria-label="Buscar participante"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por correo o nombre"
          showShortcut={false}
          value={search}
        />
        <span className={participantsTabChallengesPage.note}>
          Solo aparecen quienes se registraron con su correo; cada consulta queda en la auditoría.
          Quienes participan sin registrarse cuentan en Estadísticas.
        </span>
      </div>
      <BoardCard>
        {shown.length === 0 ? (
          <p className={participantsTabChallengesPage.empty}>
            {participants.length === 0
              ? "Todavía nadie se registró en esta edición."
              : "Nadie coincide con la búsqueda."}
          </p>
        ) : (
          <>
            <BoardTableHead
              columns={PARTICIPANTS_TABLE_COLUMNS}
              labels={PARTICIPANTS_TABLE_HEADERS}
            />
            <BoardTableList>
              {shown.map((participant) => (
                <ParticipantRow
                  canDelete={canDelete}
                  key={participant.id}
                  participant={participant}
                />
              ))}
            </BoardTableList>
          </>
        )}
      </BoardCard>
    </div>
  );
}
