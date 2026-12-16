import {
  AUDIT_ACTIONS,
  type BankDto,
  type CreateBankBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { createBankRow, isBankNameTaken } from "../../data";
import { TreasuryNameTakenError } from "../../domain";
import { toBankDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

/** A bank the catalog does not have, owned by the church and in its country (D-51). */
export function createBank(
  ctx: AuthenticatedContext,
  body: CreateBankBody,
): Promise<BankDto> {
  return withTransaction(db, async (tx) => {
    const { country } = await requireOrganization(tx, ctx.organizationId);
    if (await isBankNameTaken(tx, ctx.organizationId, country, body.name)) {
      throw new TreasuryNameTakenError("bank_name_taken", body.name);
    }
    const created = toBankDto(
      await createBankRow(tx, {
        organizationId: ctx.organizationId,
        country,
        name: body.name,
      }),
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.bank.created,
      entity: { type: "bank", id: created.id },
      after: created,
    });
    return created;
  });
}
