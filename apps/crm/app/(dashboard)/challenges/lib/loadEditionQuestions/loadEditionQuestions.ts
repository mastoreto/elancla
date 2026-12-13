import type { EditionQuestionsDto } from "@ancla/contracts";
import type { ServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";

/** How far the question bank of an edition is; `null` when the role cannot read it. */
export async function loadEditionQuestions(
  api: ServerChallengeQuestionsApiClient,
  editionId: string,
): Promise<EditionQuestionsDto | null> {
  const response = await api.challenges.editions[":id"].questions.$get({
    param: { id: editionId },
  });
  return response.ok ? response.json() : null;
}
