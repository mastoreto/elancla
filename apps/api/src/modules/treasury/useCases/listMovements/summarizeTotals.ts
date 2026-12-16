import type { MovementTotalsDto } from "@ancla/contracts";
import { Prisma } from "@ancla/db";
import type { KindTotal } from "../../data";

const MONEY_DECIMALS = 4;

/** Per currency: what came in, what went out and the difference. Counter-entries net out already. */
export function summarizeTotals(
  totals: readonly KindTotal[],
): MovementTotalsDto[] {
  const byCurrency = new Map<
    string,
    { income: Prisma.Decimal; expense: Prisma.Decimal }
  >();
  for (const total of totals) {
    const entry = byCurrency.get(total.currency) ?? {
      income: new Prisma.Decimal(0),
      expense: new Prisma.Decimal(0),
    };
    if (total.kind === "INCOME") entry.income = total.net;
    // An expense counts as an outflow: `net` is in minus out, so it is zero or negative.
    else entry.expense = total.net.negated();
    byCurrency.set(total.currency, entry);
  }
  return [...byCurrency.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, { income, expense }]) => ({
      currency,
      income: income.toFixed(MONEY_DECIMALS),
      expense: expense.toFixed(MONEY_DECIMALS),
      net: income.minus(expense).toFixed(MONEY_DECIMALS),
    }));
}
