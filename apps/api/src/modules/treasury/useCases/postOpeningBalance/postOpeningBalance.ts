import { Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { findLiveOpeningBalanceRow } from "../../data";
import { cancelPostedEntries } from "../counterEntries";
import { insertMovement } from "../insertMovement";
import { loadTreasuryClock } from "../loadTreasuryClock";
import { resolveFund } from "../resolveMovementReferences";

interface OpeningAccount {
  id: string;
  currency: string;
  /** Decimal string; negative when the account starts overdrawn. */
  openingBalance: string;
}

const OPENING_CONCEPT = "Opening balance";

/**
 * The single mechanism for opening balances (D-69): the account keeps the amount it was given and
 * the ledger carries it as an OPENING_BALANCE entry dated on the treasury start date in the
 * general fund, so balances are always the sum of entries. A zero balance posts nothing.
 */
export async function postOpeningBalance(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  account: OpeningAccount,
): Promise<void> {
  const amount = new Prisma.Decimal(account.openingBalance);
  if (amount.isZero()) return;
  const clock = await loadTreasuryClock(tx, ctx.organizationId);
  const fund = await resolveFund(tx, ctx.organizationId, null);
  await insertMovement(tx, ctx, clock, {
    kind: "OPENING_BALANCE",
    direction: amount.isPositive() ? "IN" : "OUT",
    status: "POSTED",
    operationDate: new Date(`${clock.startDate}T00:00:00.000Z`),
    accountId: account.id,
    fundId: fund.id,
    currency: account.currency,
    amount: amount.abs().toFixed(),
    concept: OPENING_CONCEPT,
  });
}

/**
 * The opening balance of an existing account changed: the entry it had is cancelled with a
 * counter-entry and the new amount is posted, so the ledger never edits an entry in place.
 */
export async function replaceOpeningBalance(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  account: OpeningAccount,
): Promise<void> {
  const current = await findLiveOpeningBalanceRow(
    tx,
    ctx.organizationId,
    account.id,
  );
  if (current) {
    const clock = await loadTreasuryClock(tx, ctx.organizationId);
    await cancelPostedEntries(
      tx,
      ctx,
      clock,
      [current],
      "Opening balance changed",
      {
        keepOriginalDate: true,
      },
    );
  }
  await postOpeningBalance(tx, ctx, account);
}
