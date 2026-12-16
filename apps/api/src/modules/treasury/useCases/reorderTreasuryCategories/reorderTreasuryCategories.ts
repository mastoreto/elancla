import {
  AUDIT_ACTIONS,
  type ReorderTreasuryCategoriesBody,
  type TreasuryCategoryListDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { listActiveCategoryRows, setCategorySortOrder } from "../../data";
import { InvalidCategoryOrderError } from "../../domain";
import { toCategoryType, toTreasuryCategoryDto } from "../../mappers";

function sameIds(
  current: readonly string[],
  requested: readonly string[],
): boolean {
  return (
    current.length === requested.length &&
    new Set(requested).size === requested.length &&
    current.every((id) => requested.includes(id))
  );
}

/** Saves the order the user dragged the active categories of one type into. */
export function reorderTreasuryCategories(
  ctx: AuthenticatedContext,
  body: ReorderTreasuryCategoriesBody,
): Promise<TreasuryCategoryListDto> {
  const type = toCategoryType(body.type);
  return withTransaction(db, async (tx) => {
    const current = await listActiveCategoryRows(tx, ctx.organizationId, type);
    const currentIds = current.map((row) => row.id);
    if (!sameIds(currentIds, body.ids)) throw new InvalidCategoryOrderError();

    for (const [position, id] of body.ids.entries()) {
      await setCategorySortOrder(tx, ctx.organizationId, id, position);
    }
    const reordered = await listActiveCategoryRows(
      tx,
      ctx.organizationId,
      type,
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.treasuryCategory.reordered,
      entity: { type: "treasuryCategory", id: ctx.organizationId },
      before: { type: body.type, ids: currentIds },
      after: { type: body.type, ids: body.ids },
    });
    return { items: reordered.map(toTreasuryCategoryDto) };
  });
}
