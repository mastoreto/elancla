import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { deleteEditionRow, findEditionRow } from "../../data";
import { EditionInUseError } from "../../domain";
import { toChallengeEditionDto } from "../../mappers";
import { churchToday } from "../churchToday";

/** Deletes an edition without devotionals (409 `edition_in_use` otherwise). */
export function deleteEdition(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  return withTransaction(db, async (tx) => {
    const current = await findEditionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The edition was not found");
    if (current._count.devotionals > 0) throw new EditionInUseError();
    await deleteEditionRow(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeEdition.deleted,
      entity: { type: "challengeEdition", id },
      before: toChallengeEditionDto(
        current,
        await churchToday(tx, ctx.organizationId),
      ),
      metadata: { entityLabel: String(current.year) },
    });
  });
}
