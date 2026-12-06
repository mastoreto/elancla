import type {
  ChallengeDevotionalDraftSnapshot,
  ChallengeDevotionalListItemDto,
} from "@ancla/contracts";
import { type RevisionRow, toRevisionSummaryDto } from "../../../editorial";

interface DevotionalListInput {
  id: string;
  editionId: string;
  defaultLocale: string;
  live: RevisionRow | null;
  working: RevisionRow | null;
}

/** The columns come from the revision being edited, which wins over the published one. */
export function toChallengeDevotionalListItemDto({
  id,
  editionId,
  defaultLocale,
  live,
  working,
}: DevotionalListInput): ChallengeDevotionalListItemDto {
  const current = working ?? live;
  const snapshot = current?.snapshot as
    | ChallengeDevotionalDraftSnapshot
    | undefined;
  return {
    id,
    editionId,
    day: snapshot?.day ?? null,
    title: snapshot?.translations?.[defaultLocale]?.title ?? null,
    publishAt: snapshot?.publishAt ?? null,
    authorProfileId: snapshot?.authorProfileId ?? null,
    live: live ? toRevisionSummaryDto(live) : null,
    working: working ? toRevisionSummaryDto(working) : null,
  };
}
