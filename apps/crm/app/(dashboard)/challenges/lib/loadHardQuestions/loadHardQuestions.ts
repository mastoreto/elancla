import type { HardQuestionsDto } from "@ancla/contracts";
import type { ServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";

/** The most missed questions of an edition; `null` when the API does not answer them. */
export async function loadHardQuestions(
  api: ServerChallengeQuestionsApiClient,
  editionId: string,
): Promise<HardQuestionsDto | null> {
  const response = await api.challenges.editions[":id"].questions.hardest.$get({
    param: { id: editionId },
  });
  return response.ok ? response.json() : null;
}
