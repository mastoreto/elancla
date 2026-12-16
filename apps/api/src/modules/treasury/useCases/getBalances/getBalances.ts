import type {
  BalanceRowDto,
  BalancesDto,
  BalancesQuery,
} from "@ancla/contracts";
import { db, Prisma } from "@ancla/db";
import {
  type BalanceSum,
  listAccountRows,
  listFundRows,
  sumBalances,
} from "../../data";
import { loadTreasuryClock } from "../loadTreasuryClock";

const MONEY_DECIMALS = 4;
const ZERO = new Prisma.Decimal(0);

interface Named {
  id: string;
  name: string;
  /** Set for accounts: they always have a balance row, even at zero. */
  currency?: string;
  archived: boolean;
}

function toRows(
  named: readonly Named[],
  sums: readonly BalanceSum[],
  currency: string | undefined,
): BalanceRowDto[] {
  const rows: BalanceRowDto[] = [];
  for (const item of named) {
    const own = sums.filter((sum) => sum.id === item.id);
    const shown =
      own.length > 0
        ? own
        : item.currency &&
            !item.archived &&
            (!currency || currency === item.currency)
          ? [{ id: item.id, currency: item.currency, balance: ZERO }]
          : [];
    for (const sum of shown) {
      rows.push({
        id: item.id,
        name: item.name,
        currency: sum.currency,
        balance: sum.balance.toFixed(MONEY_DECIMALS),
      });
    }
  }
  return rows;
}

function toTotals(sums: readonly BalanceSum[]): BalancesDto["totals"] {
  const byCurrency = new Map<string, Prisma.Decimal>();
  for (const sum of sums) {
    byCurrency.set(
      sum.currency,
      (byCurrency.get(sum.currency) ?? ZERO).plus(sum.balance),
    );
  }
  return [...byCurrency.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, balance]) => ({
      currency,
      balance: balance.toFixed(MONEY_DECIMALS),
    }));
}

/**
 * The balance of each account or fund on a day, per currency (RF-02): posted entries dated on or
 * before it. Pending, rejected and scheduled entries do not count; transfers move money between rows.
 */
export async function getBalances(
  organizationId: string,
  query: BalancesQuery,
): Promise<BalancesDto> {
  const clock = await loadTreasuryClock(db, organizationId);
  const at = query.at ?? clock.today;
  const byAccount = query.groupBy === "account";
  const sums = await sumBalances(db, {
    organizationId,
    by: byAccount ? "accountId" : "fundId",
    at,
    currency: query.currency,
  });
  const named: Named[] = byAccount
    ? (await listAccountRows(db, organizationId, true)).map((account) => ({
        id: account.id,
        name: account.name,
        currency: account.currency,
        archived: account.archivedAt !== null,
      }))
    : (await listFundRows(db, organizationId, true)).map((fund) => ({
        id: fund.id,
        name: fund.name,
        archived: fund.archivedAt !== null,
      }));
  return {
    groupBy: query.groupBy,
    at,
    items: toRows(named, sums, query.currency),
    totals: toTotals(sums),
  };
}
