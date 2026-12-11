"use client";

import type { ChallengeEditionDto, ChallengeParticipantListItemDto } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { EditionYearSelect } from "../../../components/edition-year-select";
import { ParticipantsTab } from "../participants-tab";

const participantsPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  toolbar: cn("flex flex-wrap items-center gap-3"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ParticipantsPageContentProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto | null;
  participants: readonly ChallengeParticipantListItemDto[];
}

/** The people registered in the chosen edition (D-62). */
export function ParticipantsPageContent({
  editions,
  selected,
  participants,
}: ParticipantsPageContentProps) {
  if (selected === null) {
    return (
      <BoardCard>
        <p className={participantsPageContentChallengesPage.empty}>
          Todavía no hay ediciones, así que tampoco participantes.
        </p>
      </BoardCard>
    );
  }

  return (
    <div
      className={participantsPageContentChallengesPage.container}
      data-testid="challenge-participants"
    >
      <div className={participantsPageContentChallengesPage.toolbar}>
        <EditionYearSelect
          editions={editions}
          route={getChurchRoutePath("challenges", "participants")}
          selected={selected}
        />
      </div>
      <ParticipantsTab participants={participants} />
    </div>
  );
}
