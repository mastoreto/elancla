import type { MovementDto } from "@ancla/contracts";
import { fromScaled, toScaled } from "@/lib/treasury/scaledMoney";
import type { MovementFilters } from "../../types";

type BalanceEntry = Pick<MovementDto, "id" | "status" | "direction" | "amount" | "operationDate">;

interface RunningBalanceInput {
  /** The list as shown: newest operation date first. */
  items: readonly BalanceEntry[];
  /** The account's balance on `anchorDate`, the day the list starts from. */
  anchorBalance: string;
  anchorDate: string;
}

/**
 * The balance of the account after each row (a decimal string), or `null` for a row that does not
 * count (pending, rejected or dated after the anchor). It starts from the balance on the day the
 * list opens and takes the newer rows off one by one, so the list must be the whole account.
 */
export function computeRunningBalances({
  items,
  anchorBalance,
  anchorDate,
}: RunningBalanceInput): Map<string, string | null> {
  const balances = new Map<string, string | null>();
  let balance = toScaled(anchorBalance);
  for (const item of items) {
    const counts = item.status === "posted" && item.operationDate <= anchorDate;
    if (!counts) {
      balances.set(item.id, null);
      continue;
    }
    balances.set(item.id, fromScaled(balance));
    const amount = toScaled(item.amount);
    balance += item.direction === "in" ? -amount : amount;
  }
  return balances;
}

/**
 * A running balance only means something when the list is the whole movement of one account: any
 * filter beyond the period would leave out entries that moved it.
 */
export function supportsRunningBalance(filters: MovementFilters): boolean {
  if (!filters.accountId) return false;
  return Object.entries(filters).every(
    ([key, value]) => value === undefined || key === "accountId" || key === "from" || key === "to",
  );
}
