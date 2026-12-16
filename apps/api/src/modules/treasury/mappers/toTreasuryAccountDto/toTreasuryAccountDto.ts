import type {
  TreasuryAccountDto,
  TreasuryAccountKindValue,
} from "@ancla/contracts";
import type { TreasuryAccountKind } from "@ancla/db";
import type { AccountRow } from "../../data";

const KIND_TO_WIRE: Record<TreasuryAccountKind, TreasuryAccountKindValue> = {
  CASH: "cash",
  SAFE: "safe",
  BANK: "bank",
};

export const toAccountKindValue = (
  kind: TreasuryAccountKind,
): TreasuryAccountKindValue => KIND_TO_WIRE[kind];

/** Money leaves as a decimal string with the 4 decimals the column stores. */
const MONEY_DECIMALS = 4;

export function toTreasuryAccountDto(row: AccountRow): TreasuryAccountDto {
  return {
    id: row.id,
    name: row.name,
    kind: KIND_TO_WIRE[row.kind],
    bankId: row.bankId,
    bankName: row.bank?.name ?? null,
    number: row.number,
    holder: row.holder,
    currency: row.currency,
    openingBalance: row.openingBalance.toFixed(MONEY_DECIMALS),
    version: row.version,
    archivedAt: row.archivedAt?.toISOString() ?? null,
  };
}
