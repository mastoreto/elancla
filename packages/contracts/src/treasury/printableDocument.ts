import { z } from "zod";
import { treasuryLegalDto } from "./treasuryLegalDto";

/** The treasury reports that can be printed or downloaded (D-17); each one is audited when extracted. */
export const PRINTABLE_REPORTS = [
  "treasury_ledger",
  "cash_voucher",
  "pending_documents",
] as const;
export type PrintableReport = (typeof PRINTABLE_REPORTS)[number];

/**
 * How the client turns the data into a document: it goes to the audit trail with the extraction
 * (D-17). `print` is the browser's print dialog.
 */
export const PRINT_FORMATS = ["print", "pdf", "csv"] as const;
export type PrintFormat = (typeof PRINT_FORMATS)[number];
export const DEFAULT_PRINT_FORMAT: PrintFormat = "print";

/** A printed report is a page set, not a data grid: past this many rows the period must be narrowed. */
export const PRINTABLE_MAX_ROWS = 5000;
/** The ledger covers up to one calendar year (leap year included), both days counted. */
export const LEDGER_MAX_DAYS = 366;

export const printFormatSchema = z.enum(PRINT_FORMATS);

/** Query part every printable endpoint shares. */
export const printableQueryFields = {
  format: printFormatSchema.default(DEFAULT_PRINT_FORMAT),
};

/**
 * The head every printed document carries (D-69): the legal data of the church, the number, the
 * day of issue and who extracted it (the PDF watermark of D-17 reads `issuedByName` and `issuedAt`).
 * The signature lines of the treasurer and the president are drawn by the client, never stored.
 */
export const printableHeaderFields = {
  /** Internal record, not a tax document (CFE). Cash vouchers use the code of the entry. */
  documentNumber: z.string(),
  /** ISO instant of the extraction. */
  issuedAt: z.iso.datetime(),
  /** The calendar day of issue for the church (its own time zone), `YYYY-MM-DD`. */
  issueDate: z.iso.date(),
  issuedByName: z.string().nullable(),
  issuer: treasuryLegalDto,
};
