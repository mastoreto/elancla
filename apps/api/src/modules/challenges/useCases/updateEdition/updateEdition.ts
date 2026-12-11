import {
  AUDIT_ACTIONS,
  type ChallengeEditionDto,
  type UpdateChallengeEditionBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { StaleVersionError } from "../../../blog";
import { findEditionRow, replaceEditionIfVersion } from "../../data";
import { toChallengeEditionDto, toEditionFields } from "../../mappers";
import { assertEditionInput } from "../assertEditionInput";
import { churchToday } from "../churchToday";

/** Replaces the fields and the translations; `version` is the one the editor loaded. */
export function updateEdition(
  ctx: AuthenticatedContext,
  id: string,
  { version, ...body }: UpdateChallengeEditionBody,
): Promise<ChallengeEditionDto> {
  return withTransaction(db, async (tx) => {
    const current = await findEditionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The edition was not found");
    await assertEditionInput(tx, ctx.organizationId, body, id);
    const applied = await replaceEditionIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version },
      toEditionFields(body),
    );
    if (!applied) throw new StaleVersionError();
    const updated = await findEditionRow(tx, ctx.organizationId, id);
    if (!updated) throw new NotFoundError("The edition was not found");
    const today = await churchToday(tx, ctx.organizationId);
    const after = toChallengeEditionDto(updated, today);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeEdition.updated,
      entity: { type: "challengeEdition", id },
      before: toChallengeEditionDto(current, today),
      after,
      metadata: { entityLabel: String(updated.year) },
    });
    return after;
  });
}
