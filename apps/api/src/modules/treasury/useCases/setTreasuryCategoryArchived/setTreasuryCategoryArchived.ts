import { AUDIT_ACTIONS, type TreasuryCategoryDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findCategoryRow, setCategoryArchivedIfVersion } from "../../data";
import { StaleVersionError } from "../../domain";
import { toTreasuryCategoryDto } from "../../mappers";

/**
 * Archiving takes the category out of the selectors but keeps it on the movements that used it
 * (D-69: nothing is erased). Asking for the state it already has changes nothing.
 */
export function setTreasuryCategoryArchived(
  ctx: AuthenticatedContext,
  input: { id: string; version: number; archived: boolean },
): Promise<TreasuryCategoryDto> {
  return withTransaction(db, async (tx) => {
    const current = await findCategoryRow(tx, ctx.organizationId, input.id);
    if (!current) throw new NotFoundError("The category was not found");
    if ((current.archivedAt !== null) === input.archived) {
      return toTreasuryCategoryDto(current);
    }

    const applied = await setCategoryArchivedIfVersion(
      tx,
      {
        id: input.id,
        organizationId: ctx.organizationId,
        version: input.version,
      },
      input.archived ? new Date() : null,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findCategoryRow(tx, ctx.organizationId, input.id);
    if (!updated) throw new NotFoundError("The category was not found");
    const after = toTreasuryCategoryDto(updated);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: input.archived
        ? AUDIT_ACTIONS.treasuryCategory.archived
        : AUDIT_ACTIONS.treasuryCategory.unarchived,
      entity: { type: "treasuryCategory", id: input.id },
      before: toTreasuryCategoryDto(current),
      after,
    });
    return after;
  });
}
