import type { ChallengeEditionDto, OpenAnswerDto } from "@ancla/contracts";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { OpenAnswersCard } from "../open-answers-card";
import { OpenQuestionsSwitchCard } from "../open-questions-switch-card";

const openQuestionsPageContentOpenQuestionsPage = {
  container: cn("flex max-w-[980px] flex-col gap-[18px]"),
};

interface OpenQuestionsPageContentProps {
  /** `null` when the role cannot read the setting. */
  enabled: boolean | null;
  edition: ChallengeEditionDto | null;
  answers: readonly OpenAnswerDto[];
  canEdit: boolean;
  pendingOnly: boolean;
}

/** The open questions of the summer challenge (plan 1.16): the switch and the review of the answers. */
export function OpenQuestionsPageContent({
  enabled,
  edition,
  answers,
  canEdit,
  pendingOnly,
}: OpenQuestionsPageContentProps) {
  const filterHref = (pending: boolean): string => {
    const base = getChurchRoutePath("challenges", "open-questions");
    const params = new URLSearchParams();
    if (edition) params.set("edicion", String(edition.year));
    if (pending) params.set("pendientes", "1");
    const query = params.toString();
    return query ? `${base}?${query}` : base;
  };
  return (
    <div
      className={openQuestionsPageContentOpenQuestionsPage.container}
      data-testid="open-questions-page"
    >
      {enabled === null ? null : <OpenQuestionsSwitchCard canEdit={canEdit} enabled={enabled} />}
      <OpenAnswersCard
        answers={answers}
        canEdit={canEdit}
        filterHrefs={{ all: filterHref(false), pending: filterHref(true) }}
        pendingOnly={pendingOnly}
      />
    </div>
  );
}
