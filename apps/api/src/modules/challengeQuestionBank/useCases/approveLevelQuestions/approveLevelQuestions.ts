import {
  type ApproveLevelBody,
  type ApproveLevelResponse,
  AUDIT_ACTIONS,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { approvePendingQuestions } from "../../data";
import { buildQuestionBank } from "../buildQuestionBank";
import { loadQuestionDay } from "../loadQuestionDay";

/** Approves every pending question of a level of a day ("Aprobar todas"). Audited. */
export async function approveLevelQuestions(
  ctx: AuthenticatedContext,
  devotionalId: string,
  { level }: ApproveLevelBody,
): Promise<ApproveLevelResponse> {
  const day = await loadQuestionDay(ctx.organizationId, devotionalId);
  const approved = await withTransaction(db, async (tx) => {
    const count = await approvePendingQuestions(tx, ctx.organizationId, {
      devotionalId,
      locale: day.locale,
      level,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeQuestion.levelApproved,
      entity: { type: "challengeDevotional", id: devotionalId },
      after: { level, approved: count },
    });
    return count;
  });
  return { approved, bank: await buildQuestionBank(ctx.organizationId, day) };
}
