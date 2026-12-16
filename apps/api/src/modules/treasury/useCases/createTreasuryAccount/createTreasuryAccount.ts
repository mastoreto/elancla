import {
  AUDIT_ACTIONS,
  type CreateTreasuryAccountBody,
  type TreasuryAccountDto,
} from "@ancla/contracts";
import { db, type Prisma, type TreasuryAccountKind } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { createAccountRow, isAccountNameTaken } from "../../data";
import {
  CurrencyNotEnabledError,
  mapUniqueViolation,
  TreasuryNameTakenError,
} from "../../domain";
import { toTreasuryAccountDto } from "../../mappers";
import { assertBankIsVisible } from "../assertBankIsVisible";
import { postOpeningBalance } from "../postOpeningBalance";
import { requireOrganization } from "../requireOrganization";

const KIND_FROM_WIRE: Record<
  CreateTreasuryAccountBody["kind"],
  TreasuryAccountKind
> = { cash: "CASH", safe: "SAFE", bank: "BANK" };

async function assertCreatable(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  body: CreateTreasuryAccountBody,
): Promise<void> {
  const organization = await requireOrganization(tx, ctx.organizationId);
  if (!organization.currencies.includes(body.currency)) {
    throw new CurrencyNotEnabledError(body.currency);
  }
  await assertBankIsVisible(tx, organization, body.bankId);
  if (await isAccountNameTaken(tx, ctx.organizationId, body.name)) {
    throw new TreasuryNameTakenError("account_name_taken", body.name);
  }
}

/** A cash box, a safe or a bank account with its opening balance on the start date (D-43). */
export function createTreasuryAccount(
  ctx: AuthenticatedContext,
  body: CreateTreasuryAccountBody,
): Promise<TreasuryAccountDto> {
  return mapUniqueViolation(
    withTransaction(db, async (tx) => {
      await assertCreatable(tx, ctx, body);
      const created = toTreasuryAccountDto(
        await createAccountRow(tx, {
          organizationId: ctx.organizationId,
          kind: KIND_FROM_WIRE[body.kind],
          currency: body.currency,
          name: body.name,
          bankId: body.bankId,
          number: body.number,
          holder: body.holder,
          openingBalance: body.openingBalance,
        }),
      );
      await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
        action: AUDIT_ACTIONS.treasuryAccount.created,
        entity: { type: "treasuryAccount", id: created.id },
        after: created,
      });
      await postOpeningBalance(tx, ctx, created);
      return created;
    }),
    () => new TreasuryNameTakenError("account_name_taken", body.name),
  );
}
