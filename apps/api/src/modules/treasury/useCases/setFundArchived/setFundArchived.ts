import { AUDIT_ACTIONS, type FundDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findFundRow, setFundArchivedIfVersion } from "../../data";
import { GeneralFundRequiredError, StaleVersionError } from "../../domain";
import { toFundDto } from "../../mappers";

/**
 * Archiving hides the fund from new movements; it is never deleted. The general fund cannot be
 * archived: movements without a fund go there (D-69). Asking for the state it has changes nothing.
 */
export function setFundArchived(
  ctx: AuthenticatedContext,
  input: { id: string; version: number; archived: boolean },
): Promise<FundDto> {
  return withTransaction(db, async (tx) => {
    const current = await findFundRow(tx, ctx.organizationId, input.id);
    if (!current) throw new NotFoundError("The fund was not found");
    if (input.archived && current.kind === "GENERAL") {
      throw new GeneralFundRequiredError();
    }
    if ((current.archivedAt !== null) === input.archived)
      return toFundDto(current);

    const applied = await setFundArchivedIfVersion(
      tx,
      {
        id: input.id,
        organizationId: ctx.organizationId,
        version: input.version,
      },
      input.archived ? new Date() : null,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findFundRow(tx, ctx.organizationId, input.id);
    if (!updated) throw new NotFoundError("The fund was not found");
    const after = toFundDto(updated);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: input.archived
        ? AUDIT_ACTIONS.fund.archived
        : AUDIT_ACTIONS.fund.unarchived,
      entity: { type: "fund", id: input.id },
      before: toFundDto(current),
      after,
    });
    return after;
  });
}
