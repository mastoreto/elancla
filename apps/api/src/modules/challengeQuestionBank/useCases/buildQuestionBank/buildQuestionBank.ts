import type { ChallengeQuestionBankDto } from "@ancla/contracts";
import { listInFlightRequests, listQuestionRows } from "../../data";
import { summarizeQuestionBank } from "../../domain";
import { toChallengeQuestionDto } from "../../mappers";
import type { QuestionDay } from "../loadQuestionDay";

/** The bank of a day as the CRM shows it: by level, with the counts and what is still coming. */
export async function buildQuestionBank(
  organizationId: string,
  day: QuestionDay,
): Promise<ChallengeQuestionBankDto> {
  const [rows, inFlight] = await Promise.all([
    listQuestionRows(organizationId, day.devotionalId, day.locale),
    listInFlightRequests(organizationId, [day.devotionalId]),
  ]);
  return {
    devotionalId: day.devotionalId,
    locale: day.locale,
    canGenerate: day.context !== null,
    pendingRequests: inFlight.length,
    levels: summarizeQuestionBank(rows.map(toChallengeQuestionDto)),
  };
}
