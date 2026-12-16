import type { BalanceRowDto } from "@ancla/contracts";
import { formatMoney } from "@/lib/treasury/formatMoney";
import type { FundBalance } from "../../types";

/**
 * One line per fund and currency (the general fund and each ministry's money, D-69), sorted by
 * fund name and then currency. A currency is never converted or added up with another.
 */
export function buildFundBalances(rows: readonly BalanceRowDto[]): FundBalance[] {
  return [...rows]
    .sort(
      (left, right) =>
        left.name.localeCompare(right.name) || left.currency.localeCompare(right.currency),
    )
    .map((row) => ({
      id: `${row.id}:${row.currency}`,
      name: row.name,
      currency: row.currency,
      value: formatMoney(row.balance, row.currency),
      overdrawn: row.balance.startsWith("-"),
    }));
}
