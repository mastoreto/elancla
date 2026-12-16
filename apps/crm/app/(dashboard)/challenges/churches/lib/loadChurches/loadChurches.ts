import type { CrmChurchDto } from "@ancla/contracts";
import type { ServerChallengeChurchesApiClient } from "@/lib/api/createServerChallengeChurchesApiClient";

/** Every church of the challenge, the host first. */
export async function loadChurches(api: ServerChallengeChurchesApiClient): Promise<CrmChurchDto[]> {
  const response = await api.challenges.churches.$get();
  if (!response.ok) return [];
  return (await response.json()).items;
}
