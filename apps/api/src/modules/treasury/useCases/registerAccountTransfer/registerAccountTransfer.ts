import type { CreateAccountTransferBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { uuidV7 } from "../../../../core/ids";
import type { MovementRow } from "../../data";
import { TransferCurrencyMismatchError } from "../../domain";
import { insertMovement } from "../insertMovement";
import type { TreasuryClock } from "../loadTreasuryClock";
import { resolveAccount, resolveFund } from "../resolveMovementReferences";

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/**
 * Money moves between two accounts of the same currency (a cash deposit, D-43/D-49): two linked
 * entries, neutral for income and expense. Returns the outgoing one.
 */
export async function registerAccountTransfer(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  body: CreateAccountTransferBody,
): Promise<MovementRow> {
  const from = await resolveAccount(tx, ctx.organizationId, body.accountId);
  const to = await resolveAccount(tx, ctx.organizationId, body.toAccountId);
  if (from.currency !== to.currency) throw new TransferCurrencyMismatchError();
  const fund = await resolveFund(tx, ctx.organizationId, body.fundId);

  const shared = {
    kind: "ACCOUNT_TRANSFER",
    status: "POSTED",
    operationDate: toDate(body.operationDate),
    fundId: fund.id,
    currency: from.currency,
    amount: body.amount,
    concept: body.concept,
    description: body.description,
    transferGroupId: uuidV7(),
  } as const;
  const outgoing = await insertMovement(tx, ctx, clock, {
    ...shared,
    direction: "OUT",
    accountId: from.id,
  });
  await insertMovement(tx, ctx, clock, {
    ...shared,
    direction: "IN",
    accountId: to.id,
  });
  return outgoing;
}
