import type {
  LedgerAccountDto,
  LedgerSection,
  LedgerSectionDto,
  LedgerTotalDto,
} from "@ancla/contracts";
import { Prisma } from "@ancla/db";

const MONEY_DECIMALS = 4;
const SECTION_ORDER: readonly LedgerSection[] = ["cash", "bank"];

/** Cash box and safe share the cash book; the bank accounts have the other one (D-69). */
const sectionOf = (account: LedgerAccountDto): LedgerSection =>
  account.kind === "bank" ? "bank" : "cash";

/** One total per currency summing the accounts, currencies in alphabetical order. */
function totalsPerCurrency(
  accounts: readonly LedgerAccountDto[],
): LedgerTotalDto[] {
  const byCurrency = new Map<
    string,
    Record<Exclude<keyof LedgerTotalDto, "currency">, Prisma.Decimal>
  >();
  for (const account of accounts) {
    const sums = byCurrency.get(account.currency) ?? {
      openingBalance: new Prisma.Decimal(0),
      totalIn: new Prisma.Decimal(0),
      totalOut: new Prisma.Decimal(0),
      closingBalance: new Prisma.Decimal(0),
    };
    sums.openingBalance = sums.openingBalance.plus(account.openingBalance);
    sums.totalIn = sums.totalIn.plus(account.totalIn);
    sums.totalOut = sums.totalOut.plus(account.totalOut);
    sums.closingBalance = sums.closingBalance.plus(account.closingBalance);
    byCurrency.set(account.currency, sums);
  }
  return [...byCurrency.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, sums]) => ({
      currency,
      openingBalance: sums.openingBalance.toFixed(MONEY_DECIMALS),
      totalIn: sums.totalIn.toFixed(MONEY_DECIMALS),
      totalOut: sums.totalOut.toFixed(MONEY_DECIMALS),
      closingBalance: sums.closingBalance.toFixed(MONEY_DECIMALS),
    }));
}

/**
 * Groups the accounts of the book into its cash and bank sections (only the ones that have
 * accounts) and sums them per currency, never across currencies (D-18).
 */
export function summarizeLedger(accounts: readonly LedgerAccountDto[]): {
  sections: LedgerSectionDto[];
  totals: LedgerTotalDto[];
} {
  const sections = SECTION_ORDER.map((section) => {
    const own = accounts.filter((account) => sectionOf(account) === section);
    return { section, accounts: own, totals: totalsPerCurrency(own) };
  }).filter((section) => section.accounts.length > 0);
  return { sections, totals: totalsPerCurrency(accounts) };
}
