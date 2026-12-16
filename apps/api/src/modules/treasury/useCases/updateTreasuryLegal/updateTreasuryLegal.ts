import {
  AUDIT_ACTIONS,
  type TreasuryLegalDto,
  type UpdateTreasuryLegalBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { updateLegalFields } from "../../data";
import { toTreasuryLegalDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

/** Replaces the legal data the treasury documents print (D-69). */
export function updateTreasuryLegal(
  ctx: AuthenticatedContext,
  body: UpdateTreasuryLegalBody,
): Promise<TreasuryLegalDto> {
  return withTransaction(db, async (tx) => {
    const before = toTreasuryLegalDto(
      await requireOrganization(tx, ctx.organizationId),
    );
    const after = toTreasuryLegalDto(
      await updateLegalFields(tx, ctx.organizationId, body),
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.treasuryLegal.updated,
      entity: { type: "organization", id: ctx.organizationId },
      before,
      after,
    });
    return after;
  });
}
