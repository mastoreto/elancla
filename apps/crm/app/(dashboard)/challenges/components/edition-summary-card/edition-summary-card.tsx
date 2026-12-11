import type { ChallengeEditionDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { describeEditionRelease, EDITION_STATUS_PILL } from "../../utils/editionStatus";
import { editionTitle } from "../../utils/editionTitle";
import { formatEditionPeriod } from "../../utils/formatEditionPeriod";
import type { ContentSummary } from "../../utils/summarizeContent";

const editionSummaryCardChallengesPage = {
  facts: cn("grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4"),
  fact: cn("flex min-w-0 flex-col gap-1"),
  factLabel: cn("text-xs font-bold text-[var(--tinta-apagada)]"),
  factValue: cn("text-[15px] font-semibold"),
  actions: cn("mt-5 flex flex-wrap gap-2.5"),
};

interface EditionSummaryCardProps {
  edition: ChallengeEditionDto;
  defaultLocale: string;
  summary: ContentSummary;
  canEdit: boolean;
}

interface FactProps {
  label: string;
  value: string;
  testId: string;
}

function Fact({ label, value, testId }: FactProps) {
  return (
    <div className={editionSummaryCardChallengesPage.fact}>
      <span className={editionSummaryCardChallengesPage.factLabel}>{label}</span>
      <span className={editionSummaryCardChallengesPage.factValue} data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

/** The edition at a glance: its book, period, release, state and how much content is out. */
export function EditionSummaryCard({
  edition,
  defaultLocale,
  summary,
  canEdit,
}: EditionSummaryCardProps) {
  const pill = EDITION_STATUS_PILL[edition.status];

  return (
    <BoardCard data-testid="challenge-edition-summary">
      <BoardCardHeader
        action={
          <StatusPill data-testid="challenge-edition-status" tone={pill.tone}>
            {pill.label}
          </StatusPill>
        }
        title={editionTitle(edition, defaultLocale)}
      />
      <div className={editionSummaryCardChallengesPage.facts}>
        <Fact
          label="Período"
          testId="challenge-summary-period"
          value={formatEditionPeriod(edition.startsOn, edition.endsOn)}
        />
        <Fact
          label="Liberación"
          testId="challenge-summary-release"
          value={describeEditionRelease(edition)}
        />
        <Fact
          label="Publicados"
          testId="challenge-summary-published"
          value={`${summary.published} de ${summary.total}`}
        />
        <Fact
          label="Por liberar"
          testId="challenge-summary-pending"
          value={String(summary.pendingRelease)}
        />
      </div>
      <div className={editionSummaryCardChallengesPage.actions}>
        <BoardButton
          href={`${getChurchRoutePath("challenges", "content")}?edicion=${edition.year}`}
          size="sm"
          variant="outline"
        >
          Contenido del día
        </BoardButton>
        {canEdit ? (
          <BoardButton
            href={getChurchRoutePath("challenges", "editions", edition.id)}
            size="sm"
            variant="soft"
          >
            Editar edición
          </BoardButton>
        ) : null}
      </div>
    </BoardCard>
  );
}
