"use client";

import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import type { AuthorOption } from "../../types";
import {
  DEVOTIONALS_TABLE_COLUMNS,
  DEVOTIONALS_TABLE_HEADERS,
  DevotionalRow,
} from "../devotional-row";

const devotionalsTabChallengesPage = {
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface DevotionalsTabProps {
  devotionals: readonly ChallengeDevotionalListItemDto[];
  authors: readonly AuthorOption[];
  timezone: string;
}

/** The devotionals of the edition, one per day. */
export function DevotionalsTab({ devotionals, authors, timezone }: DevotionalsTabProps) {
  const authorNames = new Map(authors.map((author) => [author.id, author.name]));

  return (
    <BoardCard>
      {devotionals.length === 0 ? (
        <p className={devotionalsTabChallengesPage.empty}>
          Esta edición todavía no tiene devocionales.
        </p>
      ) : (
        <>
          <BoardTableHead columns={DEVOTIONALS_TABLE_COLUMNS} labels={DEVOTIONALS_TABLE_HEADERS} />
          <BoardTableList>
            {devotionals.map((devotional) => (
              <DevotionalRow
                authorName={
                  devotional.authorProfileId
                    ? (authorNames.get(devotional.authorProfileId) ?? null)
                    : null
                }
                devotional={devotional}
                key={devotional.id}
                timezone={timezone}
              />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
