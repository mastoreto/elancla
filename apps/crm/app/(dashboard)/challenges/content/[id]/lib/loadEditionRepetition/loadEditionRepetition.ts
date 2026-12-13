import type { QuestionRepetitionLevelDto } from "@ancla/contracts";
import type { ServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";

/**
 * The real repetition of one day by level; empty when nobody was served that day yet or the role
 * cannot read it.
 */
export async function loadEditionRepetition(
  api: ServerChallengeQuestionsApiClient,
  editionId: string,
  devotionalId: string,
): Promise<QuestionRepetitionLevelDto[]> {
  const response = await api.challenges.editions[":id"].questions.repetition.$get({
    param: { id: editionId },
  });
  if (!response.ok) return [];
  const { days } = await response.json();
  return days.find((day) => day.devotionalId === devotionalId)?.levels ?? [];
}
