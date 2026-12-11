"use client";

import type { ChallengeRankingDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { FilterSelect } from "@/components/dashboard/board/filter-select";
import { cn } from "@/lib/utils";
import { RANKING_TOTAL_VALUE, rankingWeekOptions } from "../../utils/rankingWeekOptions";
import { RANKING_TABLE_COLUMNS, RANKING_TABLE_HEADERS, RankingRow } from "../ranking-row";

const challengeRankingCardChallengesPage = {
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

function describeEmptyRanking(ranking: ChallengeRankingDto | null): string | null {
  if (ranking === null) return "No se pudo cargar el ranking.";
  return ranking.items.length === 0 ? "Todavía no hay participantes en el ranking." : null;
}

interface ChallengeRankingCardProps {
  /** `null` when the API did not answer it. */
  ranking: ChallengeRankingDto | null;
  /** Summary page the week choice applies to. */
  route: string;
  /** Year of the shown edition: it stays in the address next to `?semana=`. */
  year: number;
}

/** Everyone's points in the edition, as a total or one week at a time (`?semana=2`). */
export function ChallengeRankingCard({ ranking, route, year }: ChallengeRankingCardProps) {
  const router = useRouter();

  const chooseWeek = (value: string) => {
    const week = value === RANKING_TOTAL_VALUE ? "" : `&semana=${value}`;
    router.push(`${route}?edicion=${year}${week}`);
  };

  const emptyMessage = describeEmptyRanking(ranking);

  return (
    <BoardCard data-testid="challenge-ranking">
      <BoardCardHeader
        action={
          ranking ? (
            <FilterSelect
              label="Semana del ranking"
              onValueChange={chooseWeek}
              options={rankingWeekOptions(ranking.weeks)}
              value={ranking.week === null ? RANKING_TOTAL_VALUE : String(ranking.week)}
            />
          ) : null
        }
        subtitle="Lecturas, cuestionarios y aciertos suman puntos en la semana de su día."
        title="Ranking"
      />
      {emptyMessage ? (
        <p className={challengeRankingCardChallengesPage.empty}>{emptyMessage}</p>
      ) : (
        <>
          <BoardTableHead columns={RANKING_TABLE_COLUMNS} labels={RANKING_TABLE_HEADERS} />
          <BoardTableList>
            {ranking?.items.map((row) => (
              <RankingRow key={row.participantId} row={row} />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
