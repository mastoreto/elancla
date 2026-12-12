import {
  AUDIT_ACTIONS,
  type ChallengeQuestionDto,
  type UpdateChallengeQuestionBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findQuestionRow, updateQuestionContent } from "../../data";
import { toChallengeQuestionDto } from "../../mappers";

/** Edits the text of a question; its status stays as the pastoral left it. Audited. */
export function updateQuestion(
  ctx: AuthenticatedContext,
  id: string,
  body: UpdateChallengeQuestionBody,
): Promise<ChallengeQuestionDto> {
  return withTransaction(db, async (tx) => {
    const current = await findQuestionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The question was not found");
    const updated = await updateQuestionContent(
      tx,
      ctx.organizationId,
      id,
      body,
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeQuestion.updated,
      entity: { type: "challengeQuestion", id },
      before: toChallengeQuestionDto(current),
      after: toChallengeQuestionDto(updated),
    });
    return toChallengeQuestionDto(updated);
  });
}
