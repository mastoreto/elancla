import type { OpenQuestionListDto } from "@ancla/contracts";
import type { ServerChallengeOpenQuestionsApiClient } from "@/lib/api/createServerChallengeOpenQuestionsApiClient";

/** The open questions of a day; `null` when the role cannot read them. */
export async function loadOpenQuestions(
  api: ServerChallengeOpenQuestionsApiClient,
  devotionalId: string,
): Promise<OpenQuestionListDto | null> {
  const response = await api.challenges.devotionals[":id"]["open-questions"].$get({
    param: { id: devotionalId },
  });
  return response.ok ? response.json() : null;
}
