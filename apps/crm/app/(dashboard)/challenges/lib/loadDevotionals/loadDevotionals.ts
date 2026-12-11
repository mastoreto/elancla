import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

/** The content of an edition, by day; empty when the role cannot read it. */
export async function loadDevotionals(
  api: ServerChallengesApiClient,
  editionId: string,
): Promise<ChallengeDevotionalListItemDto[]> {
  const response = await api.challenges.devotionals.$get({ query: { editionId } });
  if (!response.ok) return [];
  return (await response.json()).items;
}
