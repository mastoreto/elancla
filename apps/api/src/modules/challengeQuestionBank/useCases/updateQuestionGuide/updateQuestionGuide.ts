import {
  AUDIT_ACTIONS,
  type QuestionGuideBody,
  type QuestionGuideDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { findQuestionGuide, saveQuestionGuide } from "../../data";

/** Replaces the church's guide for the AI questions; the next generation already uses it. */
export async function updateQuestionGuide(
  source: AuditSource,
  organizationId: string,
  body: QuestionGuideBody,
): Promise<QuestionGuideDto> {
  await withTransaction(db, async (tx) => {
    const before = await findQuestionGuide(organizationId, tx);
    await saveQuestionGuide(tx, organizationId, body.guide);
    await writeAudit(tx, source, {
      action: AUDIT_ACTIONS.challengeQuestion.guideUpdated,
      entity: { type: "challengeSettings", id: organizationId },
      before: { guide: before },
      after: { guide: body.guide },
    });
  });
  return { guide: body.guide };
}
