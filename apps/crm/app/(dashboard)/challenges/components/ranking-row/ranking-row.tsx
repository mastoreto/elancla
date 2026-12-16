import { type ChallengeRankingRowDto, formatPoints } from "@ancla/contracts";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import { rankingParticipantLabel } from "../../utils/rankingParticipantLabel";

/** Shared by the table head and every row so the columns stay aligned. */
export const RANKING_TABLE_COLUMNS = "64px minmax(0,2fr) 90px 110px 90px 90px 100px 90px 100px";
export const RANKING_TABLE_HEADERS = [
  "Puesto",
  "Participante",
  "Lecturas",
  "Cuestionarios",
  "Aciertos",
  "Salidas",
  "Penalización",
  "A mitad",
  "Puntos",
];

/** The CRM is in Spanish: halves show as "7,5". */
const CRM_LOCALE = "es";

const rankingRowChallengesPage = {
  position: cn("text-[15px] font-bold tabular-nums"),
  name: cn("min-w-0 basis-full truncate text-[15px] font-semibold sm:basis-auto"),
  number: cn("text-[13px] tabular-nums text-[var(--tinta-suave)]"),
  penalty: cn("text-[13px] tabular-nums text-primary"),
  points: cn("text-[15px] font-bold tabular-nums"),
};

interface RankingRowProps {
  row: ChallengeRankingRowDto;
}

/** One participant of the ranking with what their points are made of. */
export function RankingRow({ row }: RankingRowProps) {
  return (
    <BoardTableRow columns={RANKING_TABLE_COLUMNS} data-testid="challenge-ranking-row">
      <span className={rankingRowChallengesPage.position}>{row.position}</span>
      <span className={rankingRowChallengesPage.name}>{rankingParticipantLabel(row)}</span>
      <span className={rankingRowChallengesPage.number}>{row.readings}</span>
      <span className={rankingRowChallengesPage.number}>{row.quizzes}</span>
      <span className={rankingRowChallengesPage.number}>{row.correctAnswers}</span>
      <span className={rankingRowChallengesPage.number} data-testid="challenge-ranking-leaves">
        {row.leaves}
      </span>
      <span className={rankingRowChallengesPage.penalty} data-testid="challenge-ranking-penalty">
        {row.penaltyPoints > 0 ? `−${formatPoints(row.penaltyPoints, CRM_LOCALE)}` : "—"}
      </span>
      <span className={rankingRowChallengesPage.number} data-testid="challenge-ranking-halved">
        {row.halvedDays > 0 ? row.halvedDays : "—"}
      </span>
      <span className={rankingRowChallengesPage.points} data-testid="challenge-ranking-points">
        {formatPoints(row.points, CRM_LOCALE)}
      </span>
    </BoardTableRow>
  );
}
