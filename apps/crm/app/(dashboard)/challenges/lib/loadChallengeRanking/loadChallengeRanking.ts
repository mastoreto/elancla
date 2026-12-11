import type { ChallengeRankingDto } from "@ancla/contracts";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

/**
 * The points ranking of an edition (`week` omitted = the total). Every read is audited (D-62),
 * so callers load it only for who may see participants. `null` when the API does not answer it.
 */
export async function loadChallengeRanking(
  api: ServerChallengesApiClient,
  { editionId, week }: { editionId: string; week: number | undefined },
): Promise<ChallengeRankingDto | null> {
  const response = await api.challenges.ranking.$get({
    query: { editionId, ...(week === undefined ? {} : { week: String(week) }) },
  });
  if (!response.ok) return null;
  return response.json();
}
