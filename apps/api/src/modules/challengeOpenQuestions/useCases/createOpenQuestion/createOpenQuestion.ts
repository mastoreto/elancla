import {
  AUDIT_ACTIONS,
  type CreateOpenQuestionBody,
  type OpenQuestionDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { loadQuestionDay } from "../../../challengeQuestionBank";
import { createOpenQuestionRows } from "../../data";
import { toOpenQuestionDto } from "../../mappers";

/** The pastoral writes a question and its reference: it is approved at once, since they wrote it. */
export async function createOpenQuestion(
  ctx: AuthenticatedContext,
  devotionalId: string,
  body: CreateOpenQuestionBody,
): Promise<OpenQuestionDto> {
  const day = await loadQuestionDay(ctx.organizationId, devotionalId);
  return withTransaction(db, async (tx) => {
    const [row] = await createOpenQuestionRows(tx, ctx.organizationId, [
      {
        ...body,
        devotionalId,
        locale: day.locale,
        source: "AUTHOR",
        status: "APPROVED",
        model: null,
      },
    ]);
    if (!row) throw new Error("The open question was not created");
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeOpenQuestion.created,
      entity: { type: "challengeOpenQuestion", id: row.id },
      after: { prompt: row.prompt },
      metadata: { devotionalId },
    });
    return toOpenQuestionDto(row);
  });
}
