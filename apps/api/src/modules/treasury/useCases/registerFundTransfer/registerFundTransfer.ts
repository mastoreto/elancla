import type { CreateFundTransferBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { uuidV7 } from "../../../../core/ids";
import type { MovementRow } from "../../data";
import { insertMovement } from "../insertMovement";
import type { TreasuryClock } from "../loadTreasuryClock";
import { resolveAccount, resolveFund } from "../resolveMovementReferences";

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/**
 * Money changes owner inside one account, e.g. a ministry returning what it did not spend (D-49):
 * two linked entries, neutral for income and expense. Returns the outgoing one.
 */
export async function registerFundTransfer(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  body: CreateFundTransferBody,
): Promise<MovementRow> {
  const account = await resolveAccount(tx, ctx.organizationId, body.accountId);
  const from = await resolveFund(tx, ctx.organizationId, body.fromFundId);
  const to = await resolveFund(tx, ctx.organizationId, body.toFundId);

  const shared = {
    kind: "FUND_TRANSFER",
    status: "POSTED",
    operationDate: toDate(body.operationDate),
    accountId: account.id,
    currency: account.currency,
    amount: body.amount,
    concept: body.concept,
    description: body.description,
    transferGroupId: uuidV7(),
  } as const;
  const outgoing = await insertMovement(tx, ctx, clock, {
    ...shared,
    direction: "OUT",
    fundId: from.id,
  });
  await insertMovement(tx, ctx, clock, {
    ...shared,
    direction: "IN",
    fundId: to.id,
  });
  return outgoing;
}
