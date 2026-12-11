import type {
  ChallengeDevotionalListItemDto,
  ChallengeEditionDto,
  ChallengeRankingDto,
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
  /** `null` when the role may not see participants, or the API did not answer. */
  ranking: ChallengeRankingDto | null;
  canViewRanking: boolean;
  canCreate: boolean;
  canEdit: boolean;
}
