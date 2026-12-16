import { z } from "zod";
import { MOVEMENT_DOCUMENT_TYPES, MOVEMENT_KINDS } from "./movementConstants";
import {
  LEDGER_MAX_DAYS,
  printableHeaderFields,
  printableQueryFields,
} from "./printableDocument";
import { TREASURY_ACCOUNT_KINDS } from "./treasuryConstants";

const MS_PER_DAY = 86_400_000;

const daysBetweenInclusive = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY) + 1;

export const treasuryLedgerQuery = z
  .strictObject({
    /** First day of the period, included. */
    from: z.iso.date(),
    /** Last day of the period, included. */
    to: z.iso.date(),
    /** Only this account; every cash, safe and bank account when absent. */
    accountId: z.uuid().optional(),
    ...printableQueryFields,
  })
  .refine((query) => query.to >= query.from, {
    path: ["to"],
    message: "The period ends before it starts",
  })
  .refine(
    (query) => daysBetweenInclusive(query.from, query.to) <= LEDGER_MAX_DAYS,
    {
      path: ["to"],
      message: `The period is longer than ${LEDGER_MAX_DAYS} days`,
    },
  );
export type TreasuryLedgerQuery = z.infer<typeof treasuryLedgerQuery>;

/** Cash (cash box and safe) and the bank accounts are kept in separate books today (D-69). */
export const LEDGER_SECTIONS = ["cash", "bank"] as const;
export type LedgerSection = (typeof LEDGER_SECTIONS)[number];

/** One entry that counted in the period, oldest first. Money is a decimal string with 4 decimals. */
export const ledgerRowDto = z.strictObject({
  movementId: z.uuid(),
  code: z.string(),
  operationDate: z.iso.date(),
  kind: z.enum(MOVEMENT_KINDS),
  concept: z.string(),
  counterpartyName: z.string().nullable(),
  categoryName: z.string().nullable(),
  fundName: z.string(),
  documentType: z.enum(MOVEMENT_DOCUMENT_TYPES).nullable(),
  documentNumber: z.string().nullable(),
  /** Money that came into the account; null when the entry took money out. */
  amountIn: z.string().nullable(),
  amountOut: z.string().nullable(),
  /** The balance of the account after this row. */
  balance: z.string(),
  /** The entry was cancelled later: it stays in the book next to its counter-entry. */
  voided: z.boolean(),
  /** The entry is the counter-entry of a cancelled one. */
  counterEntry: z.boolean(),
});
export type LedgerRowDto = z.infer<typeof ledgerRowDto>;

/** Opening, money in, money out and closing of a currency. */
export const ledgerTotalDto = z.strictObject({
  currency: z.string(),
  openingBalance: z.string(),
  totalIn: z.string(),
  totalOut: z.string(),
  closingBalance: z.string(),
});
export type LedgerTotalDto = z.infer<typeof ledgerTotalDto>;

export const ledgerAccountDto = z.strictObject({
  accountId: z.uuid(),
  name: z.string(),
  kind: z.enum(TREASURY_ACCOUNT_KINDS),
  bankName: z.string().nullable(),
  number: z.string().nullable(),
  currency: z.string(),
  /**
   * The balance the day before the period. The opening-balance entries dated inside the period
   * (the books starting on `from`) are folded into it instead of listed as movements.
   */
  openingBalance: z.string(),
  totalIn: z.string(),
  totalOut: z.string(),
  closingBalance: z.string(),
  rows: z.array(ledgerRowDto),
});
export type LedgerAccountDto = z.infer<typeof ledgerAccountDto>;

export const ledgerSectionDto = z.strictObject({
  section: z.enum(LEDGER_SECTIONS),
  accounts: z.array(ledgerAccountDto),
  /** One per currency, summing the accounts of the section. */
  totals: z.array(ledgerTotalDto),
});
export type LedgerSectionDto = z.infer<typeof ledgerSectionDto>;

/** The treasury book of a period (D-69): cash and bank, with opening, movements and closing. */
export const treasuryLedgerDto = z.strictObject({
  ...printableHeaderFields,
  from: z.iso.date(),
  to: z.iso.date(),
  /** Only the sections with accounts. */
  sections: z.array(ledgerSectionDto),
  /** One per currency, summing every section. */
  totals: z.array(ledgerTotalDto),
  /** Entries listed in the book: what the audit trail records as the size of the extraction. */
  rowCount: z.number().int().nonnegative(),
});
export type TreasuryLedgerDto = z.infer<typeof treasuryLedgerDto>;
