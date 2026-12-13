import {
  AUDIT_ACTIONS,
  type ChallengeQuestionDto,
  type SetQuestionStatusBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findQuestionRow, updateQuestionStatus } from "../../data";
import { toChallengeQuestionDto } from "../../mappers";

/** Approves, discards or sends back to review one question. Only approved ones reach participants. Audited. */
export function setQuestionStatus(
  ctx: AuthenticatedContext,
  id: string,
  { status }: SetQuestionStatusBody,
): Promise<ChallengeQuestionDto> {
  return withTransaction(db, async (tx) => {
    const current = await findQuestionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The question was not found");
    const updated = await updateQuestionStatus(
      tx,
      ctx.organizationId,
      id,
      status,
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeQuestion.statusChanged,
      entity: { type: "challengeQuestion", id },
      before: { status: current.status },
      after: { status: updated.status },
      metadata: { devotionalId: current.devotionalId, level: current.level },
    });
    return toChallengeQuestionDto(updated);
  });
}
