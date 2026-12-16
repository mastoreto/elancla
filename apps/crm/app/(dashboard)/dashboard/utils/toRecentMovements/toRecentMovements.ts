import type { MovementDto } from "@ancla/contracts";
import { formatMoney } from "@/lib/treasury/formatMoney";
import type { RecentMovement } from "../../types";

const RECENT_COUNT = 6;

/** Only what moved money in or out: not transfers, opening balances, counter-entries or cancelled ones. */
function isRecentCandidate(movement: MovementDto): boolean {
  const isLedger = movement.kind === "income" || movement.kind === "expense";
  return isLedger && !movement.voided && movement.voidsMovementId === null;
}

/** The summary's "recent movements": the newest income and expense entries, written for the card. */
export function toRecentMovements(movements: readonly MovementDto[]): RecentMovement[] {
  return movements
    .filter(isRecentCandidate)
    .slice(0, RECENT_COUNT)
    .map((movement) => {
      const incoming = movement.direction === "in";
      return {
        id: movement.id,
        concept: movement.concept,
        note: movement.counterpartyName ?? movement.categoryName ?? movement.accountName,
        kind: incoming ? "income" : "expense",
        amount: `${incoming ? "+" : "−"} ${formatMoney(movement.amount, movement.currency)}`,
      };
    });
}
