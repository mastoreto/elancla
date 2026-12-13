import type { FlaggedAttemptsDto } from "@ancla/contracts";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

/**
 * The attempts the server marked as irregular. They name people and every read is audited (D-62),
 * so callers load them only for who may see participants. `null` when the API does not answer.
 */
export async function loadFlaggedAttempts(
  api: ServerChallengesApiClient,
  editionId: string,
): Promise<FlaggedAttemptsDto | null> {
  const response = await api.challenges["quiz-attempts"].flagged.$get({ query: { editionId } });
  return response.ok ? response.json() : null;
}
