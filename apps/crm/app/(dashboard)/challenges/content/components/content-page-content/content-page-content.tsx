"use client";

import {
  type ChallengeDevotionalListItemDto,
  type ChallengeEditionDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { EditionYearSelect } from "../../../components/edition-year-select";
import type { ChallengeSite } from "../../../types";
import { DevotionalsTable } from "../devotionals-table";
import { NewDevotionalMenu } from "../new-devotional-menu";

const contentPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  toolbar: cn("flex flex-wrap items-center gap-3"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ContentPageContentProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto | null;
  devotionals: readonly ChallengeDevotionalListItemDto[];
  site: ChallengeSite;
  /** Address of the challenge site; null when it is not set or the role cannot read it. */
  siteUrl: string | null;
  /** ISO moment the page was rendered at. */
  now: string;
}

/** The content of the chosen edition, one entry per day, articles and quizzes together. */
export function ContentPageContent({
  editions,
  selected,
  devotionals,
  site,
  siteUrl,
  now,
}: ContentPageContentProps) {
  const access = useAccess();

  if (selected === null) {
    return (
      <BoardCard>
        <p className={contentPageContentChallengesPage.empty}>
          Todavía no hay ediciones. Crea la primera para cargar su contenido.
        </p>
      </BoardCard>
    );
  }

  return (
    <div className={contentPageContentChallengesPage.container}>
      <div className={contentPageContentChallengesPage.toolbar}>
        <EditionYearSelect
          editions={editions}
          route={getChurchRoutePath("challenges", "content")}
          selected={selected}
        />
        <span className={contentPageContentChallengesPage.description}>
          Cada día se libera según la configuración de la edición (hora de la iglesia:{" "}
          {site.timezone}).
        </span>
        {can(access, PERMISSIONS.challenges.create) ? (
          <NewDevotionalMenu editionId={selected.id} />
        ) : null}
      </div>
      <DevotionalsTable
        devotionals={devotionals}
        editionStatus={selected.status}
        now={now}
        siteUrl={siteUrl}
        timezone={site.timezone}
      />
    </div>
  );
}
