import type { ServerChallengeOpenQuestionsApiClient } from "@/lib/api/createServerChallengeOpenQuestionsApiClient";

/** Whether open questions are being served; `null` when the role cannot read it. */
export async function loadOpenQuestionsSettings(
  api: ServerChallengeOpenQuestionsApiClient,
): Promise<boolean | null> {
  const response = await api.challenges["open-questions"].settings.$get();
  if (!response.ok) return null;
  return (await response.json()).enabled;
}
