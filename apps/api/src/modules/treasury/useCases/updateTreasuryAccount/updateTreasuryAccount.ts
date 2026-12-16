import {
  AUDIT_ACTIONS,
  type TreasuryAccountDto,
  type UpdateTreasuryAccountBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findAccountRow,
  isAccountNameTaken,
  updateAccountIfVersion,
} from "../../data";
import {
  BankFieldsMismatchError,
  StaleVersionError,
  TreasuryNameTakenError,
} from "../../domain";
import { toTreasuryAccountDto } from "../../mappers";
import { assertBankIsVisible } from "../assertBankIsVisible";
import { replaceOpeningBalance } from "../postOpeningBalance";
import { requireOrganization } from "../requireOrganization";

/** Replaces the editable fields; the kind and the currency stay (movements are posted in them). */
export function updateTreasuryAccount(
  ctx: AuthenticatedContext,
  id: string,
  { version, ...body }: UpdateTreasuryAccountBody,
): Promise<TreasuryAccountDto> {
  return withTransaction(db, async (tx) => {
    const current = await findAccountRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The account was not found");

    const isBank = current.kind === "BANK";
    if (
      isBank
        ? body.bankId === null
        : body.bankId !== null || body.number !== null
    ) {
      throw new BankFieldsMismatchError();
    }
    const organization = await requireOrganization(tx, ctx.organizationId);
    await assertBankIsVisible(tx, organization, body.bankId);
    if (await isAccountNameTaken(tx, ctx.organizationId, body.name, id)) {
      throw new TreasuryNameTakenError("account_name_taken", body.name);
    }

    const applied = await updateAccountIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version },
      body,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findAccountRow(tx, ctx.organizationId, id);
    if (!updated) throw new NotFoundError("The account was not found");
    const after = toTreasuryAccountDto(updated);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.treasuryAccount.updated,
      entity: { type: "treasuryAccount", id },
      before: toTreasuryAccountDto(current),
      after,
    });
    if (!current.openingBalance.equals(updated.openingBalance)) {
      await replaceOpeningBalance(tx, ctx, after);
    }
    return after;
  });
}
