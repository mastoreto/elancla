import type { MovementKindValue, MovementStatusValue } from "@ancla/contracts";
import type { MovementKind, Prisma } from "@ancla/db";

const KIND_TO_DB: Record<MovementKindValue, MovementKind> = {
  income: "INCOME",
  expense: "EXPENSE",
  account_transfer: "ACCOUNT_TRANSFER",
  fund_transfer: "FUND_TRANSFER",
  opening_balance: "OPENING_BALANCE",
};

export const toKind = (kind: MovementKindValue): MovementKind =>
  KIND_TO_DB[kind];

/**
 * Posted: counted entries that are still standing. Voided: anything cancelled, whether by a
 * counter-entry or while it was still pending.
 */
export function toStatusFilter(
  status: MovementStatusValue,
): Prisma.MovementWhereInput {
  switch (status) {
    case "posted":
      return { status: "POSTED", voidedAt: null };
    case "pending_approval":
      return { status: "PENDING_APPROVAL" };
    case "rejected":
      return { status: "REJECTED" };
    case "voided":
      return { voidedAt: { not: null } };
  }
}
