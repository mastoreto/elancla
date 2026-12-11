import type { ChallengeStatsDto } from "@ancla/contracts";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

/** The totals of an edition; `null` when the API does not answer them. */
export async function loadChallengeStats(
  api: ServerChallengesApiClient,
  editionId: string,
): Promise<ChallengeStatsDto | null> {
  const response = await api.challenges.stats.$get({ query: { editionId } });
  if (!response.ok) return null;
  return response.json();
}
