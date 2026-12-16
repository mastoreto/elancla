import { Prisma } from "@ancla/db";
import type { PurgeCandidateRow } from "../../data";

const MONEY_DECIMALS = 4;

export interface BalanceImpact {
  accountId: string;
  fundId: string;
  currency: string;
  /** Decimal string; positive when the erased entries added money, negative when they took it. */
  net: string;
}

/**
 * What each (account, fund, currency) balance changes by when these entries leave the ledger: in
 * minus out of the posted ones. A group that nets to zero is left out.
 */
export function summarizeBalanceImpact(
  rows: readonly Pick<
    PurgeCandidateRow,
    "status" | "direction" | "amount" | "accountId" | "fundId" | "currency"
  >[],
): BalanceImpact[] {
  const groups = new Map<string, BalanceImpact & { total: Prisma.Decimal }>();
  for (const row of rows) {
    if (row.status !== "POSTED") continue;
    const key = `${row.accountId}:${row.fundId}:${row.currency}`;
    const group = groups.get(key) ?? {
      accountId: row.accountId,
      fundId: row.fundId,
      currency: row.currency,
      net: "",
      total: new Prisma.Decimal(0),
    };
    group.total =
      row.direction === "IN"
        ? group.total.plus(row.amount)
        : group.total.minus(row.amount);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ total, ...group }) => ({
    ...group,
    net: total.toFixed(MONEY_DECIMALS),
  }));
}
