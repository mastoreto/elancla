import type { db, Prisma } from "@ancla/db";
import { Prisma as PrismaRuntime } from "@ancla/db";
import { afterCursor } from "./movementFilters";
import { type MovementRow, movementInclude } from "./movementsRepository";

type Client = Prisma.TransactionClient | typeof db;

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/** One page of the list, newest operation date first; one row more than asked tells there is a next page. */
export function listMovementRows(
  client: Client,
  input: {
    where: Prisma.MovementWhereInput;
    cursor: { operationDate: string; id: string } | null;
    limit: number;
  },
): Promise<MovementRow[]> {
  const where: Prisma.MovementWhereInput = input.cursor
    ? { AND: [input.where, afterCursor(input.cursor)] }
    : input.where;
  return client.movement.findMany({
    where,
    include: movementInclude,
    orderBy: [{ operationDate: "desc" }, { id: "desc" }],
    take: input.limit + 1,
  });
}

export interface KindTotal {
  currency: string;
  kind: "INCOME" | "EXPENSE";
  /** In minus out: a counter-entry of an income is an `OUT` income. */
  net: Prisma.Decimal;
}

/**
 * What the filtered set earned and spent per currency. Only entries that count are added (posted
 * and already dated), and transfers and opening balances never appear: they are neutral (D-43).
 */
export async function sumIncomeAndExpense(
  client: Client,
  where: Prisma.MovementWhereInput,
  today: string,
): Promise<KindTotal[]> {
  const groups = await client.movement.groupBy({
    by: ["currency", "kind", "direction"],
    where: {
      AND: [
        where,
        {
          status: "POSTED",
          kind: { in: ["INCOME", "EXPENSE"] },
          operationDate: { lte: toDate(today) },
        },
      ],
    },
    _sum: { amount: true },
  });
  const totals = new Map<string, KindTotal>();
  for (const group of groups) {
    if (group.kind !== "INCOME" && group.kind !== "EXPENSE") continue;
    const key = `${group.currency}:${group.kind}`;
    const entry = totals.get(key) ?? {
      currency: group.currency,
      kind: group.kind,
      net: new PrismaRuntime.Decimal(0),
    };
    const sum = group._sum.amount ?? new PrismaRuntime.Decimal(0);
    entry.net =
      group.direction === "IN" ? entry.net.plus(sum) : entry.net.minus(sum);
    totals.set(key, entry);
  }
  return [...totals.values()];
}

export interface BalanceSum {
  /** The account or the fund. */
  id: string;
  currency: string;
  balance: Prisma.Decimal;
}

/** In minus out of the entries that count on `at` (posted and dated on or before it). */
export async function sumBalances(
  client: Client,
  input: {
    organizationId: string;
    by: "accountId" | "fundId";
    at: string;
    currency?: string;
  },
): Promise<BalanceSum[]> {
  const groups = await client.movement.groupBy({
    by: [input.by, "currency", "direction"],
    where: {
      organizationId: input.organizationId,
      status: "POSTED",
      operationDate: { lte: toDate(input.at) },
      ...(input.currency ? { currency: input.currency } : {}),
    },
    _sum: { amount: true },
  });
  const balances = new Map<string, BalanceSum>();
  for (const group of groups) {
    const id = group[input.by];
    const key = `${id}:${group.currency}`;
    const entry = balances.get(key) ?? {
      id,
      currency: group.currency,
      balance: new PrismaRuntime.Decimal(0),
    };
    const sum = group._sum.amount ?? new PrismaRuntime.Decimal(0);
    entry.balance =
      group.direction === "IN"
        ? entry.balance.plus(sum)
        : entry.balance.minus(sum);
    balances.set(key, entry);
  }
  return [...balances.values()];
}
