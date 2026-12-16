import {
  AUDIT_ACTIONS,
  type OpenQuestionDto,
  type UpdateOpenQuestionBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findOpenQuestionRow, updateOpenQuestionContent } from "../../data";
import { toOpenQuestionDto } from "../../mappers";

/** Edits the text and the reference of an open question; its status does not change. Audited. */
export function updateOpenQuestion(
  ctx: AuthenticatedContext,
  id: string,
  body: UpdateOpenQuestionBody,
): Promise<OpenQuestionDto> {
  return withTransaction(db, async (tx) => {
    const current = await findOpenQuestionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The question was not found");
    const updated = await updateOpenQuestionContent(
      tx,
      ctx.organizationId,
      id,
      body,
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeOpenQuestion.updated,
      entity: { type: "challengeOpenQuestion", id },
      before: { prompt: current.prompt, reference: current.reference },
      after: { prompt: updated.prompt, reference: updated.reference },
      metadata: { devotionalId: current.devotionalId },
    });
    return toOpenQuestionDto(updated);
  });
}
