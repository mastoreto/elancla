import type { OpenAnswerDto } from "@ancla/contracts";
import type { ServerChallengeOpenQuestionsApiClient } from "@/lib/api/createServerChallengeOpenQuestionsApiClient";

/** The written answers of an edition, newest first; empty when the role cannot read them. */
export async function loadOpenAnswers(
  api: ServerChallengeOpenQuestionsApiClient,
  editionId: string,
  pendingOnly: boolean,
): Promise<OpenAnswerDto[]> {
  const response = await api.challenges.editions[":id"]["open-answers"].$get({
    param: { id: editionId },
    query: { pending: pendingOnly ? "true" : "false" },
  });
  if (!response.ok) return [];
  return (await response.json()).answers;
}
