import type {
  ChallengeDevotionalDraftSnapshot,
  ChallengeDevotionalListItemDto,
} from "@ancla/contracts";
import { type RevisionRow, toRevisionSummaryDto } from "../../../editorial";
import { type ReleaseEdition, releaseAt } from "../../domain";

interface DevotionalListInput {
  id: string;
  editionId: string;
  defaultLocale: string;
  edition: ReleaseEdition;
  timezone: string;
  live: RevisionRow | null;
  working: RevisionRow | null;
}

/** The columns come from the revision being edited, which wins over the published one. */
export function toChallengeDevotionalListItemDto({
  id,
  editionId,
  defaultLocale,
  edition,
  timezone,
  live,
  working,
}: DevotionalListInput): ChallengeDevotionalListItemDto {
  const current = working ?? live;
  const snapshot = current?.snapshot as
    | ChallengeDevotionalDraftSnapshot
    | undefined;
  const liveSnapshot = live?.snapshot as
    | ChallengeDevotionalDraftSnapshot
    | undefined;
  return {
    id,
    editionId,
    day: snapshot?.day ?? null,
    title: snapshot?.translations?.[defaultLocale]?.title ?? null,
    kind: snapshot?.kind ?? "article",
    slug: liveSnapshot?.translations?.[defaultLocale]?.slug ?? null,
    releaseAt: snapshot?.day
      ? releaseAt(edition, snapshot.day, timezone).toISOString()
      : null,
    authorProfileId: snapshot?.authorProfileId ?? null,
    live: live ? toRevisionSummaryDto(live) : null,
    working: working ? toRevisionSummaryDto(working) : null,
  };
}
