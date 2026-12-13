import { Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { ChallengeRankingCard } from "../challenge-ranking-card";
import { ChallengeStats } from "../challenge-stats";
import { EditionSummaryCard } from "../edition-summary-card";
import { EditionYearSelect } from "../edition-year-select";
import { FlaggedAttemptsCard } from "../flagged-attempts-card";
import { HardQuestionsCard } from "../hard-questions-card";
import { UpcomingDaysCard } from "../upcoming-days-card";
import type { SummaryPageContentProps } from "./types";

const summaryPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  toolbar: cn("flex flex-wrap items-center gap-3"),
  empty: cn("flex flex-col items-center gap-4 py-8 text-center"),
  emptyText: cn("max-w-md text-sm text-[var(--tinta-apagada)]"),
  icon: cn("size-4"),
};

/** The summer challenge at a glance: the chosen edition, its numbers and what comes next. */
export function SummaryPageContent({
  editions,
  selected,
  site,
  summary,
  upcoming,
  stats,
  ranking,
  hardest,
  flagged,
  canViewRanking,
  canCreate,
  canEdit,
}: SummaryPageContentProps) {
  if (selected === null) {
    return (
      <BoardCard>
        <div className={summaryPageContentChallengesPage.empty}>
          <p className={summaryPageContentChallengesPage.emptyText}>
            Todavía no hay ediciones del Desafío de verano. Crea la primera para empezar a cargar su
            contenido.
          </p>
          {canCreate ? (
            <BoardButton
              data-testid="challenge-edition-new"
              href={getChurchRoutePath("challenges", "editions", "new")}
              variant="primary"
            >
              <Plus aria-hidden="true" className={summaryPageContentChallengesPage.icon} />
              Nueva edición
            </BoardButton>
          ) : null}
        </div>
      </BoardCard>
    );
  }

  return (
    <div className={summaryPageContentChallengesPage.container}>
      <div className={summaryPageContentChallengesPage.toolbar}>
        <EditionYearSelect
          editions={editions}
          route={getChurchRoutePath("challenges")}
          selected={selected}
        />
      </div>
      <EditionSummaryCard
        canEdit={canEdit}
        defaultLocale={site.defaultLocale}
        edition={selected}
        summary={summary}
      />
      <ChallengeStats stats={stats} />
      {canViewRanking ? (
        <ChallengeRankingCard
          ranking={ranking}
          route={getChurchRoutePath("challenges")}
          year={selected.year}
        />
      ) : null}
      <HardQuestionsCard hardest={hardest} />
      {canViewRanking ? <FlaggedAttemptsCard attempts={flagged} /> : null}
      <UpcomingDaysCard items={upcoming} timezone={site.timezone} />
    </div>
  );
}
