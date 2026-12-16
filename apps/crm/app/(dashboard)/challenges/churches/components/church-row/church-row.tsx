"use client";

import type { CrmChurchDto } from "@ancla/contracts";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { ChurchEditSheet } from "../church-edit-sheet";

/** Shared by the table head and every row so the columns stay aligned. */
export const CHURCHES_TABLE_COLUMNS = "minmax(0,2fr) 110px 90px 130px 60px";
export const CHURCHES_TABLE_HEADERS = ["Iglesia", "Código", "Personas", "Estado", ""];

const churchRowChallengesPage = {
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  name: cn("truncate text-[15px] font-bold"),
  city: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  code: cn("font-mono text-[14px] font-bold tracking-wider"),
  count: cn("text-[13px] text-[var(--tinta-suave)]"),
  actions: cn("flex items-center sm:justify-end"),
  icon: cn("size-4"),
};

interface ChurchRowProps {
  church: CrmChurchDto;
  canEdit: boolean;
}

/** A church: who, its code to invite, how many people joined, and the way to edit it. */
export function ChurchRow({ church, canEdit }: ChurchRowProps) {
  const [editing, setEditing] = useState(false);

  return (
    <BoardTableRow columns={CHURCHES_TABLE_COLUMNS} data-testid="challenge-church-row">
      <div className={churchRowChallengesPage.main}>
        <span className={churchRowChallengesPage.name}>{church.name}</span>
        <span className={churchRowChallengesPage.city}>
          {church.city} · {church.country}
        </span>
      </div>
      <span className={churchRowChallengesPage.code} data-testid="challenge-church-code">
        {church.code}
      </span>
      <span className={churchRowChallengesPage.count}>{church.members}</span>
      <span>
        <StatusPill tone={church.status === "active" ? "green" : "ink"}>
          {church.isHost ? "Anfitriona" : church.status === "active" ? "Activa" : "Oculta"}
        </StatusPill>
      </span>
      <div className={churchRowChallengesPage.actions}>
        {canEdit ? (
          <>
            <button
              aria-label={`Editar ${church.name}`}
              className={rowIconButtonClass}
              data-testid="challenge-church-edit"
              onClick={() => setEditing(true)}
              type="button"
            >
              <Pencil aria-hidden="true" className={churchRowChallengesPage.icon} />
            </button>
            {editing ? <ChurchEditSheet church={church} onClose={() => setEditing(false)} /> : null}
          </>
        ) : null}
      </div>
    </BoardTableRow>
  );
}
