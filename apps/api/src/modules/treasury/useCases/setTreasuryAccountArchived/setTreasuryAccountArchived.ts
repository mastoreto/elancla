import { AUDIT_ACTIONS, type TreasuryAccountDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findAccountRow, setAccountArchivedIfVersion } from "../../data";
import { StaleVersionError } from "../../domain";
import { toTreasuryAccountDto } from "../../mappers";

/**
 * Archiving hides the account from new movements; it is never deleted (D-69 keeps everything).
 * Asking for the state it already has changes nothing.
 */
export function setTreasuryAccountArchived(
  ctx: AuthenticatedContext,
  input: { id: string; version: number; archived: boolean },
): Promise<TreasuryAccountDto> {
  return withTransaction(db, async (tx) => {
    const current = await findAccountRow(tx, ctx.organizationId, input.id);
    if (!current) throw new NotFoundError("The account was not found");
    if ((current.archivedAt !== null) === input.archived) {
      return toTreasuryAccountDto(current);
    }

    const applied = await setAccountArchivedIfVersion(
      tx,
      {
        id: input.id,
        organizationId: ctx.organizationId,
        version: input.version,
      },
      input.archived ? new Date() : null,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findAccountRow(tx, ctx.organizationId, input.id);
    if (!updated) throw new NotFoundError("The account was not found");
    const after = toTreasuryAccountDto(updated);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: input.archived
        ? AUDIT_ACTIONS.treasuryAccount.archived
        : AUDIT_ACTIONS.treasuryAccount.unarchived,
      entity: { type: "treasuryAccount", id: input.id },
      before: toTreasuryAccountDto(current),
      after,
    });
    return after;
  });
}
