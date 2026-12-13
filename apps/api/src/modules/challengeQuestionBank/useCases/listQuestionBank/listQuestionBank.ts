import type { ChallengeQuestionBankDto } from "@ancla/contracts";
import { buildQuestionBank } from "../buildQuestionBank";
import { loadQuestionDay } from "../loadQuestionDay";

/** The bank of one day, grouped by level. */
export async function listQuestionBank(
  organizationId: string,
  devotionalId: string,
): Promise<ChallengeQuestionBankDto> {
  return buildQuestionBank(
    organizationId,
    await loadQuestionDay(organizationId, devotionalId),
  );
}
