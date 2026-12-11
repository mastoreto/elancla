"use client";

import type { ChallengeDevotionalListItemDto, ChallengeEditionStatus } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import { devotionalSiteUrl } from "../../utils/devotionalSiteUrl";
import {
  DEVOTIONALS_TABLE_COLUMNS,
  DEVOTIONALS_TABLE_HEADERS,
  DevotionalRow,
} from "../devotional-row";

const devotionalsTableChallengesPage = {
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface DevotionalsTableProps {
  devotionals: readonly ChallengeDevotionalListItemDto[];
  timezone: string;
  editionStatus: ChallengeEditionStatus;
  /** Address of the challenge site; null when it is not set or the role cannot read it. */
  siteUrl: string | null;
  /** When the page was rendered: what counts as already released. */
  now: string;
}

/** The days of the edition, in order, each one an article or a quiz. */
export function DevotionalsTable({
  devotionals,
  timezone,
  editionStatus,
  siteUrl,
  now,
}: DevotionalsTableProps) {
  return (
    <BoardCard>
      {devotionals.length === 0 ? (
        <p className={devotionalsTableChallengesPage.empty}>
          Esta edición todavía no tiene contenido. Crea el primer artículo o cuestionario.
        </p>
      ) : (
        <>
          <BoardTableHead columns={DEVOTIONALS_TABLE_COLUMNS} labels={DEVOTIONALS_TABLE_HEADERS} />
          <BoardTableList>
            {devotionals.map((devotional) => (
              <DevotionalRow
                devotional={devotional}
                key={devotional.id}
                siteUrl={devotionalSiteUrl(devotional, {
                  siteUrl,
                  editionStatus,
                  now: new Date(now),
                })}
                timezone={timezone}
              />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
