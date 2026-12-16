import type { OpenQuestionListDto } from "@ancla/contracts";
import { loadQuestionDay } from "../../../challengeQuestionBank";
import { listOpenQuestionRows } from "../../data";
import { toOpenQuestionDto } from "../../mappers";

/** The open questions of a day in the church's language, with the reference answers (CRM only). */
export async function listOpenQuestions(
  organizationId: string,
  devotionalId: string,
): Promise<OpenQuestionListDto> {
  const day = await loadQuestionDay(organizationId, devotionalId);
  const rows = await listOpenQuestionRows(
    organizationId,
    devotionalId,
    day.locale,
  );
  return {
    devotionalId,
    locale: day.locale,
    canPropose: day.context !== null,
    questions: rows.map(toOpenQuestionDto),
  };
}
