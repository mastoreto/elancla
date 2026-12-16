import type { LedgerAccountDto, LedgerRowDto } from "@ancla/contracts";
import { Prisma } from "@ancla/db";
import type { AccountRow, PrintableEntryRow } from "../../data";
import { DOCUMENT_TYPE_TO_WIRE, KIND_TO_WIRE, toDay } from "../toMovementDto";
import { toAccountKindValue } from "../toTreasuryAccountDto";

const MONEY_DECIMALS = 4;
const ZERO = new Prisma.Decimal(0);

const signedAmount = (entry: PrintableEntryRow): Prisma.Decimal =>
  entry.direction === "IN" ? entry.amount : entry.amount.negated();

interface LedgerInput {
  accounts: readonly AccountRow[];
  /** The balance of each account the day before the period. */
  openingBefore: ReadonlyMap<string, Prisma.Decimal>;
  /** Counted entries of the period, oldest first. */
  entries: readonly PrintableEntryRow[];
  /** List the account even when it is archived and has nothing to show. */
  keepEmpty: boolean;
}

function toRow(
  entry: PrintableEntryRow,
  balance: Prisma.Decimal,
): LedgerRowDto {
  const isIn = entry.direction === "IN";
  return {
    movementId: entry.id,
    code: entry.code,
    operationDate: toDay(entry.operationDate),
    kind: KIND_TO_WIRE[entry.kind],
    concept: entry.concept,
    counterpartyName: entry.counterpartyName,
    categoryName: entry.category?.name ?? null,
    fundName: entry.fund.name,
    documentType: entry.documentType
      ? DOCUMENT_TYPE_TO_WIRE[entry.documentType]
      : null,
    documentNumber: entry.documentNumber,
    amountIn: isIn ? entry.amount.toFixed(MONEY_DECIMALS) : null,
    amountOut: isIn ? null : entry.amount.toFixed(MONEY_DECIMALS),
    balance: balance.toFixed(MONEY_DECIMALS),
    voided: entry.voidedAt !== null,
    counterEntry: entry.voidsMovementId !== null,
  };
}

function toAccountDto(
  account: AccountRow,
  opening: Prisma.Decimal,
  entries: readonly PrintableEntryRow[],
): LedgerAccountDto {
  // The opening balance entries of the period are the start of the book, not movements of it.
  const startingBalance = entries
    .filter((entry) => entry.kind === "OPENING_BALANCE")
    .reduce((sum, entry) => sum.plus(signedAmount(entry)), opening);
  let balance = startingBalance;
  let totalIn = ZERO;
  let totalOut = ZERO;
  const rows: LedgerRowDto[] = [];
  for (const entry of entries) {
    if (entry.kind === "OPENING_BALANCE") continue;
    balance = balance.plus(signedAmount(entry));
    if (entry.direction === "IN") totalIn = totalIn.plus(entry.amount);
    else totalOut = totalOut.plus(entry.amount);
    rows.push(toRow(entry, balance));
  }
  return {
    accountId: account.id,
    name: account.name,
    kind: toAccountKindValue(account.kind),
    bankName: account.bank?.name ?? null,
    number: account.number,
    currency: account.currency,
    openingBalance: startingBalance.toFixed(MONEY_DECIMALS),
    totalIn: totalIn.toFixed(MONEY_DECIMALS),
    totalOut: totalOut.toFixed(MONEY_DECIMALS),
    closingBalance: balance.toFixed(MONEY_DECIMALS),
    rows,
  };
}

/**
 * The account pages of the treasury book: opening balance, the entries of the period with the
 * running balance, and closing. An archived account with nothing to show is left out (unless
 * `keepEmpty`, when one account was asked for by name); an active one always has its page, even
 * at zero.
 */
export function toLedgerAccountDtos(input: LedgerInput): LedgerAccountDto[] {
  const pages: LedgerAccountDto[] = [];
  for (const account of input.accounts) {
    const page = toAccountDto(
      account,
      input.openingBefore.get(account.id) ?? ZERO,
      input.entries.filter((entry) => entry.accountId === account.id),
    );
    const hasActivity =
      page.rows.length > 0 || !new Prisma.Decimal(page.openingBalance).isZero();
    if (input.keepEmpty || account.archivedAt === null || hasActivity) {
      pages.push(page);
    }
  }
  return pages;
}
