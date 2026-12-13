import type { ChallengeQuestionBankDto } from "@ancla/contracts";
import type { ServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";

/** The question bank of a day; `null` when the role cannot read it (the tab is then hidden). */
export async function loadQuestionBank(
  api: ServerChallengeQuestionsApiClient,
  devotionalId: string,
): Promise<ChallengeQuestionBankDto | null> {
  const response = await api.challenges.devotionals[":id"].questions.$get({
    param: { id: devotionalId },
  });
  return response.ok ? response.json() : null;
}
