import {
  AUDIT_ACTIONS,
  type TreasuryCategoryDto,
  type UpdateTreasuryCategoryBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findCategoryRow,
  isCategoryNameTaken,
  updateCategoryIfVersion,
} from "../../data";
import {
  mapUniqueViolation,
  StaleVersionError,
  TreasuryNameTakenError,
} from "../../domain";
import { toTreasuryCategoryDto } from "../../mappers";

/** Renames a category or changes its code; its type is fixed. */
export function updateTreasuryCategory(
  ctx: AuthenticatedContext,
  id: string,
  { version, ...body }: UpdateTreasuryCategoryBody,
): Promise<TreasuryCategoryDto> {
  return mapUniqueViolation(
    withTransaction(db, async (tx) => {
      const current = await findCategoryRow(tx, ctx.organizationId, id);
      if (!current) throw new NotFoundError("The category was not found");
      if (
        await isCategoryNameTaken(
          tx,
          ctx.organizationId,
          current.type,
          body.name,
          id,
        )
      ) {
        throw new TreasuryNameTakenError("category_name_taken", body.name);
      }

      const applied = await updateCategoryIfVersion(
        tx,
        { id, organizationId: ctx.organizationId, version },
        body,
      );
      if (!applied) throw new StaleVersionError();

      const updated = await findCategoryRow(tx, ctx.organizationId, id);
      if (!updated) throw new NotFoundError("The category was not found");
      const after = toTreasuryCategoryDto(updated);
      await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
        action: AUDIT_ACTIONS.treasuryCategory.updated,
        entity: { type: "treasuryCategory", id },
        before: toTreasuryCategoryDto(current),
        after,
      });
      return after;
    }),
    () => new TreasuryNameTakenError("category_name_taken", body.name),
  );
}
