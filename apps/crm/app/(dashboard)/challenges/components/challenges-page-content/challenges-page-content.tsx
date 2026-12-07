"use client";

import {
  type ChallengeDevotionalListItemDto,
  type ChallengeEditionDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import type { AuthorOption, ChallengeSite } from "../../types";
import {
  DEVOTIONALS_TABLE_COLUMNS,
  DEVOTIONALS_TABLE_HEADERS,
  DevotionalRow,
} from "../devotional-row";
import { EditionBar } from "../edition-bar";
import { NewDevotionalDialog } from "../new-devotional-dialog";

const challengesPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ChallengesPageContentProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto | null;
  devotionals: readonly ChallengeDevotionalListItemDto[];
  authors: readonly AuthorOption[];
  site: ChallengeSite;
}

/** The summer challenge (D-61): the editions, which one the site shows, and its devotionals. */
export function ChallengesPageContent({
  editions,
  selected,
  devotionals,
  authors,
  site,
}: ChallengesPageContentProps) {
  const access = useAccess();
  const authorNames = new Map(authors.map((author) => [author.id, author.name]));

  return (
    <div className={challengesPageContentChallengesPage.container}>
      <div className={challengesPageContentChallengesPage.intro}>
        <span className={challengesPageContentChallengesPage.description}>
          El sitio del Desafío de verano muestra solo la edición activa. Los devocionales
          programados aparecen como “próximos” hasta su fecha (hora de la iglesia: {site.timezone}).
        </span>
        {selected && can(access, PERMISSIONS.challenges.create) ? (
          <NewDevotionalDialog editionId={selected.id} />
        ) : null}
      </div>
      <EditionBar defaultLocale={site.defaultLocale} editions={editions} selected={selected} />
      <BoardCard>
        {selected === null ? (
          <p className={challengesPageContentChallengesPage.empty}>
            Todavía no hay ediciones. Crea la primera para cargar sus devocionales.
          </p>
        ) : devotionals.length === 0 ? (
          <p className={challengesPageContentChallengesPage.empty}>
            Esta edición todavía no tiene devocionales.
          </p>
        ) : (
          <>
            <BoardTableHead
              columns={DEVOTIONALS_TABLE_COLUMNS}
              labels={DEVOTIONALS_TABLE_HEADERS}
            />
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
                  timezone={site.timezone}
                />
              ))}
            </BoardTableList>
          </>
        )}
      </BoardCard>
    </div>
  );
}
