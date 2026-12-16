import {
  AUDIT_ACTIONS,
  type OpenQuestionDto,
  type SetOpenQuestionStatusBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findOpenQuestionRow, updateOpenQuestionStatus } from "../../data";
import { toOpenQuestionDto } from "../../mappers";

/** Approves, discards or sends back to review one open question. Only approved ones are served. */
export function setOpenQuestionStatus(
  ctx: AuthenticatedContext,
  id: string,
  { status }: SetOpenQuestionStatusBody,
): Promise<OpenQuestionDto> {
  return withTransaction(db, async (tx) => {
    const current = await findOpenQuestionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The question was not found");
    const updated = await updateOpenQuestionStatus(
      tx,
      ctx.organizationId,
      id,
      status,
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeOpenQuestion.statusChanged,
      entity: { type: "challengeOpenQuestion", id },
      before: { status: current.status },
      after: { status: updated.status },
      metadata: { devotionalId: current.devotionalId },
    });
    return toOpenQuestionDto(updated);
  });
}
