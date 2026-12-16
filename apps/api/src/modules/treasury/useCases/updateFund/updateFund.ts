import {
  AUDIT_ACTIONS,
  type FundDto,
  type UpdateFundBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findFundRow,
  isFundNameTaken,
  updateFundNameIfVersion,
} from "../../data";
import { StaleVersionError, TreasuryNameTakenError } from "../../domain";
import { toFundDto } from "../../mappers";

/** Renames a fund. Its kind and its ministry are not editable. */
export function updateFund(
  ctx: AuthenticatedContext,
  id: string,
  { version, name }: UpdateFundBody,
): Promise<FundDto> {
  return withTransaction(db, async (tx) => {
    const current = await findFundRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The fund was not found");
    if (await isFundNameTaken(tx, ctx.organizationId, name, id)) {
      throw new TreasuryNameTakenError("fund_name_taken", name);
    }

    const applied = await updateFundNameIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version },
      name,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findFundRow(tx, ctx.organizationId, id);
    if (!updated) throw new NotFoundError("The fund was not found");
    const after = toFundDto(updated);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.fund.updated,
      entity: { type: "fund", id },
      before: toFundDto(current),
      after,
    });
    return after;
  });
}
