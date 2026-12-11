import type {
  ChallengeDevotionalListItemDto,
  ChallengeEditionDto,
  ChallengeStatsDto,
} from "@ancla/contracts";
import type { ChallengeSite } from "../../types";
import type { ContentSummary } from "../../utils/summarizeContent";

export interface SummaryPageContentProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto | null;
  site: ChallengeSite;
  summary: ContentSummary;
  /** The next contents to be released, soonest first. */
  upcoming: readonly ChallengeDevotionalListItemDto[];
  stats: ChallengeStatsDto | null;
  canCreate: boolean;
  canEdit: boolean;
}
