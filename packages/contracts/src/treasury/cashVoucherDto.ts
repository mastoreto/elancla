import { z } from "zod";
import {
  MOVEMENT_DIRECTIONS,
  MOVEMENT_DOCUMENT_STATUSES,
  MOVEMENT_DOCUMENT_TYPES,
  MOVEMENT_KINDS,
  MOVEMENT_PAYMENT_METHODS,
} from "./movementConstants";
import {
  printableHeaderFields,
  printableQueryFields,
} from "./printableDocument";

export const cashVoucherQuery = z.strictObject(printableQueryFields);
export type CashVoucherQuery = z.infer<typeof cashVoucherQuery>;

/** What the voucher states about the entry. */
export const cashVoucherEntryDto = z.strictObject({
  movementId: z.uuid(),
  /** MOV-2026-000123, the correlative of the entry. */
  code: z.string(),
  kind: z.enum(MOVEMENT_KINDS),
  direction: z.enum(MOVEMENT_DIRECTIONS),
  operationDate: z.iso.date(),
  concept: z.string(),
  description: z.string().nullable(),
  currency: z.string(),
  amount: z.string(),
  accountName: z.string(),
  fundName: z.string(),
  categoryName: z.string().nullable(),
  counterpartyName: z.string().nullable(),
  counterpartyTaxId: z.string().nullable(),
  paymentMethod: z.enum(MOVEMENT_PAYMENT_METHODS).nullable(),
  paymentReference: z.string().nullable(),
  documentType: z.enum(MOVEMENT_DOCUMENT_TYPES).nullable(),
  documentNumber: z.string().nullable(),
  documentStatus: z.enum(MOVEMENT_DOCUMENT_STATUSES).nullable(),
  documentNote: z.string().nullable(),
  billedToOrganization: z.boolean(),
  /** Who signed the voucher, when it was not the treasurer. */
  signedByName: z.string().nullable(),
  createdByName: z.string().nullable(),
});
export type CashVoucherEntryDto = z.infer<typeof cashVoucherEntryDto>;

/** The cash voucher of one income or expense (D-69). Its number is the code of the entry. */
export const cashVoucherDto = z.strictObject({
  ...printableHeaderFields,
  entry: cashVoucherEntryDto,
});
export type CashVoucherDto = z.infer<typeof cashVoucherDto>;
