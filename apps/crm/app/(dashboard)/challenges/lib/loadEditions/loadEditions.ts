import type { ChallengeEditionDto } from "@ancla/contracts";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

/** Every edition, latest year first; empty when the role cannot read them. */
export async function loadEditions(api: ServerChallengesApiClient): Promise<ChallengeEditionDto[]> {
  const response = await api.challenges.editions.$get();
  if (!response.ok) return [];
  return (await response.json()).items;
}
