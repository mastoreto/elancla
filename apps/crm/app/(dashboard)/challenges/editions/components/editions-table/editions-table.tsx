"use client";

import type { ChallengeEditionDto } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import { EDITIONS_TABLE_COLUMNS, EDITIONS_TABLE_HEADERS, EditionRow } from "../edition-row";

const editionsTableChallengesPage = {
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface EditionsTableProps {
  editions: readonly ChallengeEditionDto[];
  defaultLocale: string;
}

/** Every edition of the challenge, latest year first. */
export function EditionsTable({ editions, defaultLocale }: EditionsTableProps) {
  return (
    <BoardCard>
      {editions.length === 0 ? (
        <p className={editionsTableChallengesPage.empty}>
          Todavía no hay ediciones. Crea la primera para cargar su contenido.
        </p>
      ) : (
        <>
          <BoardTableHead columns={EDITIONS_TABLE_COLUMNS} labels={EDITIONS_TABLE_HEADERS} />
          <BoardTableList>
            {editions.map((edition) => (
              <EditionRow defaultLocale={defaultLocale} edition={edition} key={edition.id} />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
