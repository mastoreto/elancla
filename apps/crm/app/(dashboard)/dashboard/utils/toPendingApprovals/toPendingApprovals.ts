import type { MovementDto } from "@ancla/contracts";
import { getChurchRoutePath } from "@/lib/church";
import { formatMoney } from "@/lib/treasury/formatMoney";
import type { PendingApproval } from "../../types";

const TONES: readonly PendingApproval["tone"][] = ["rose", "gold", "green"];
const MAX_INITIALS = 2;

function initialsOf(name: string | null): string {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_INITIALS)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/** The expenses waiting for the board's votes, written for the summary card. */
export function toPendingApprovals(movements: readonly MovementDto[]): PendingApproval[] {
  return movements.map((movement, index) => ({
    id: movement.id,
    initials: initialsOf(movement.createdByName),
    title: movement.concept,
    owner: [movement.fundName, movement.createdByName].filter(Boolean).join(" · "),
    amount: formatMoney(movement.amount, movement.currency),
    tone: TONES[index % TONES.length] ?? "rose",
    href: `${getChurchRoutePath("movements")}?detail=${movement.id}`,
  }));
}
