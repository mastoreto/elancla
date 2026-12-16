"use client";

import type { CrmChurchDto } from "@ancla/contracts";
import { PERMISSIONS } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { AddChallengeAdminCard } from "../add-challenge-admin-card";
import { CHURCHES_TABLE_COLUMNS, CHURCHES_TABLE_HEADERS, ChurchRow } from "../church-row";

const churchesPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  note: cn("text-[13px] leading-normal text-[var(--tinta-apagada)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ChurchesPageContentProps {
  churches: readonly CrmChurchDto[];
}

/** The churches of the challenge (plan 1.15): their codes, members and fair-play notice. */
export function ChurchesPageContent({ churches }: ChurchesPageContentProps) {
  const canEdit = can(useAccess(), PERMISSIONS.challenges.edit);

  return (
    <div className={churchesPageContentChallengesPage.container} data-testid="challenge-churches">
      <p className={churchesPageContentChallengesPage.note}>
        Cada iglesia lee y responde lo mismo; el código solo las agrupa en el ranking «Mi iglesia».
        El Ancla es la iglesia anfitriona y no se puede ocultar.
      </p>
      <BoardCard>
        {churches.length === 0 ? (
          <p className={churchesPageContentChallengesPage.empty}>Todavía no hay iglesias.</p>
        ) : (
          <>
            <BoardTableHead columns={CHURCHES_TABLE_COLUMNS} labels={CHURCHES_TABLE_HEADERS} />
            <BoardTableList>
              {churches.map((church) => (
                <ChurchRow canEdit={canEdit} church={church} key={church.id} />
              ))}
            </BoardTableList>
          </>
        )}
      </BoardCard>
      {canEdit ? <AddChallengeAdminCard /> : null}
    </div>
  );
}
