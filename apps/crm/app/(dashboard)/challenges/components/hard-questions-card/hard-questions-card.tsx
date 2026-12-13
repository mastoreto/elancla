import { type HardQuestionsDto, QUESTION_REPETITION_MAX_RATE } from "@ancla/contracts";
import Link from "next/link";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import {
  BoardTableHead,
  BoardTableList,
  BoardTableRow,
} from "@/components/dashboard/board/board-table";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { errorRateLabel } from "../../utils/errorRateLabel";

const HARD_QUESTIONS_COLUMNS = "64px minmax(0,1fr) 90px 100px 100px";
const HARD_QUESTIONS_HEADERS = ["Día", "Pregunta", "Nivel", "Servida", "Errores"];

const hardQuestionsCardChallengesPage = {
  day: cn("text-[15px] font-bold tabular-nums text-primary underline-offset-2 hover:underline"),
  prompt: cn("min-w-0 basis-full text-sm font-semibold sm:basis-auto"),
  number: cn("text-[13px] tabular-nums text-[var(--tinta-suave)]"),
  errors: cn("text-[15px] font-bold tabular-nums"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface HardQuestionsCardProps {
  /** `null` when the API did not answer it. */
  hardest: HardQuestionsDto | null;
}

function describeEmpty(hardest: HardQuestionsDto | null): string | null {
  if (hardest === null) return "No se pudieron cargar las preguntas.";
  if (hardest.items.length > 0) return null;
  return `Todavía ninguna pregunta aprobada se sirvió ${hardest.minServed} veces: aparecerán a medida que haya intentos.`;
}

/**
 * The approved questions people miss the most. A level whose questions are almost all missed is
 * too hard; one that almost nobody misses is too easy: edit or discard them from the day.
 */
export function HardQuestionsCard({ hardest }: HardQuestionsCardProps) {
  const emptyMessage = describeEmpty(hardest);
  return (
    <BoardCard data-testid="challenge-hard-questions">
      <BoardCardHeader
        subtitle={`Preguntas con más errores, para calibrar los niveles. Solo cuentan las que se sirvieron al menos ${hardest?.minServed ?? "varias"} veces. La repetición de cada día se ve en su pestaña Preguntas (meta: menos de ${Math.round(QUESTION_REPETITION_MAX_RATE * 100)} %).`}
        title="Preguntas con más errores"
      />
      {emptyMessage ? (
        <p className={hardQuestionsCardChallengesPage.empty}>{emptyMessage}</p>
      ) : (
        <>
          <BoardTableHead columns={HARD_QUESTIONS_COLUMNS} labels={HARD_QUESTIONS_HEADERS} />
          <BoardTableList>
            {hardest?.items.map((item) => (
              <BoardTableRow
                columns={HARD_QUESTIONS_COLUMNS}
                data-testid="challenge-hard-question-row"
                key={item.questionId}
              >
                <Link
                  className={hardQuestionsCardChallengesPage.day}
                  href={getChurchRoutePath("challenges", "content", item.devotionalId)}
                >
                  Día {item.day ?? "—"}
                </Link>
                <span className={hardQuestionsCardChallengesPage.prompt}>{item.prompt}</span>
                <span className={hardQuestionsCardChallengesPage.number}>Nivel {item.level}</span>
                <span className={hardQuestionsCardChallengesPage.number}>
                  {item.timesServed} veces
                </span>
                <span className={hardQuestionsCardChallengesPage.errors}>
                  {errorRateLabel(item.errorRate)}
                </span>
              </BoardTableRow>
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
