import type { ChallengeParticipantListItemDto } from "@ancla/contracts";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

/**
 * The registered participants of an edition. Every call leaves an audit entry (D-62), so it is
 * loaded once per visit to the tab and the search filters this list in the browser.
 */
export async function loadParticipants(
  api: ServerChallengesApiClient,
  editionId: string,
): Promise<ChallengeParticipantListItemDto[]> {
  const response = await api.challenges.participants.$get({ query: { editionId } });
  if (!response.ok) return [];
  return (await response.json()).items;
}
