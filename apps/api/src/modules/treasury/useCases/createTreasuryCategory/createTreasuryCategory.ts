import {
  AUDIT_ACTIONS,
  type CreateTreasuryCategoryBody,
  type TreasuryCategoryDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import {
  createCategoryRow,
  isCategoryNameTaken,
  nextCategorySortOrder,
} from "../../data";
import { mapUniqueViolation, TreasuryNameTakenError } from "../../domain";
import { toCategoryType, toTreasuryCategoryDto } from "../../mappers";

/** A new category goes last of its type (D-44). The movement form uses this too. */
export function createTreasuryCategory(
  ctx: AuthenticatedContext,
  body: CreateTreasuryCategoryBody,
): Promise<TreasuryCategoryDto> {
  const type = toCategoryType(body.type);
  return mapUniqueViolation(
    withTransaction(db, async (tx) => {
      if (await isCategoryNameTaken(tx, ctx.organizationId, type, body.name)) {
        throw new TreasuryNameTakenError("category_name_taken", body.name);
      }
      const created = toTreasuryCategoryDto(
        await createCategoryRow(tx, {
          organizationId: ctx.organizationId,
          type,
          name: body.name,
          code: body.code,
          sortOrder: await nextCategorySortOrder(tx, ctx.organizationId, type),
          createdById: ctx.user.id,
        }),
      );
      await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
        action: AUDIT_ACTIONS.treasuryCategory.created,
        entity: { type: "treasuryCategory", id: created.id },
        after: created,
      });
      return created;
    }),
    () => new TreasuryNameTakenError("category_name_taken", body.name),
  );
}
