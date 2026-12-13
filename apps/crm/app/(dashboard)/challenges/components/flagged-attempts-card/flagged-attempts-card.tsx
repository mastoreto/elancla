import { type FlaggedAttemptsDto, formatPoints } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import {
  BoardTableHead,
  BoardTableList,
  BoardTableRow,
} from "@/components/dashboard/board/board-table";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { flaggedParticipantLabel } from "../../utils/flaggedParticipantLabel";
import { flagReasonLabel } from "../../utils/flagReasonLabel";

const FLAGGED_ATTEMPTS_COLUMNS = "minmax(0,1.5fr) 64px minmax(0,2fr) 80px 90px";
const FLAGGED_ATTEMPTS_HEADERS = ["Participante", "Día", "Motivo", "Salidas", "Puntos"];
/** The CRM is in Spanish: halves show as "7,5". */
const CRM_LOCALE = "es";

const flaggedAttemptsCardChallengesPage = {
  name: cn("min-w-0 basis-full truncate text-[15px] font-semibold sm:basis-auto"),
  number: cn("text-[13px] tabular-nums text-[var(--tinta-suave)]"),
  reason: cn("min-w-0 text-[13px] text-[var(--tinta-suave)]"),
  points: cn("text-[15px] font-bold tabular-nums"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface FlaggedAttemptsCardProps {
  /** `null` when the API did not answer it. */
  attempts: FlaggedAttemptsDto | null;
}

function describeEmpty(attempts: FlaggedAttemptsDto | null): string | null {
  if (attempts === null) return "No se pudieron cargar los intentos marcados.";
  return attempts.items.length === 0 ? "No hay intentos marcados." : null;
}

/** Attempts the server found irregular, newest first, for the pastoral to review. */
export function FlaggedAttemptsCard({ attempts }: FlaggedAttemptsCardProps) {
  const emptyMessage = describeEmpty(attempts);
  return (
    <BoardCard data-testid="challenge-flagged-attempts">
      <BoardCardHeader
        action={
          <BoardButton
            href={getChurchRoutePath("challenges", "participants")}
            size="sm"
            variant="outline"
          >
            Ver participantes
          </BoardButton>
        }
        subtitle="Cuestionarios muy rápidos, con casi todo el tiempo usado y sin salidas, o enviados tarde. Una marca no prueba trampa: sirve para mirar con atención."
        title="Intentos marcados"
      />
      {emptyMessage ? (
        <p className={flaggedAttemptsCardChallengesPage.empty}>{emptyMessage}</p>
      ) : (
        <>
          <BoardTableHead columns={FLAGGED_ATTEMPTS_COLUMNS} labels={FLAGGED_ATTEMPTS_HEADERS} />
          <BoardTableList>
            {attempts?.items.map((item) => (
              <BoardTableRow
                columns={FLAGGED_ATTEMPTS_COLUMNS}
                data-testid="challenge-flagged-attempt-row"
                key={item.attemptId}
              >
                <span className={flaggedAttemptsCardChallengesPage.name}>
                  {flaggedParticipantLabel(item)}
                </span>
                <span className={flaggedAttemptsCardChallengesPage.number}>{item.day ?? "—"}</span>
                <span className={flaggedAttemptsCardChallengesPage.reason}>
                  {flagReasonLabel(item.flagReason)}
                </span>
                <span className={flaggedAttemptsCardChallengesPage.number}>{item.leaves}</span>
                <span className={flaggedAttemptsCardChallengesPage.points}>
                  {formatPoints(item.points, CRM_LOCALE)}
                </span>
              </BoardTableRow>
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
