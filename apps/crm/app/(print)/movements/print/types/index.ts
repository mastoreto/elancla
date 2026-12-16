import type { TreasuryLedgerDto } from "@ancla/contracts";

/** What every printed treasury document carries in its head (D-69). */
export type PrintableHeaderData = Pick<
  TreasuryLedgerDto,
  "documentNumber" | "issuedAt" | "issueDate" | "issuedByName" | "issuer"
>;

/** A page that could not load its data, or the form that asks for it. */
export type PrintableOutcome<T> = { ok: true; data: T } | { ok: false; message: string };
