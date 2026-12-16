import { z } from "zod";
import {
  MOVEMENT_DOCUMENT_TYPES,
  MOVEMENT_PAYMENT_METHODS,
} from "./movementConstants";
import {
  printableHeaderFields,
  printableQueryFields,
} from "./printableDocument";

export const pendingDocumentsQuery = z
  .strictObject({
    /** Operation date, included. */
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    ...printableQueryFields,
  })
  .refine((query) => !query.from || !query.to || query.to >= query.from, {
    path: ["to"],
    message: "The period ends before it starts",
  });
export type PendingDocumentsQuery = z.infer<typeof pendingDocumentsQuery>;

export const pendingDocumentRowDto = z.strictObject({
  movementId: z.uuid(),
  code: z.string(),
  operationDate: z.iso.date(),
  /** Days since the money went out, counted to today. */
  daysPending: z.number().int().nonnegative(),
  concept: z.string(),
  accountName: z.string(),
  fundName: z.string(),
  categoryName: z.string().nullable(),
  counterpartyName: z.string().nullable(),
  counterpartyTaxId: z.string().nullable(),
  paymentMethod: z.enum(MOVEMENT_PAYMENT_METHODS).nullable(),
  paymentReference: z.string().nullable(),
  documentType: z.enum(MOVEMENT_DOCUMENT_TYPES).nullable(),
  documentNumber: z.string().nullable(),
  /** Why the backing is still pending. */
  documentNote: z.string().nullable(),
  currency: z.string(),
  amount: z.string(),
  createdByName: z.string().nullable(),
});
export type PendingDocumentRowDto = z.infer<typeof pendingDocumentRowDto>;

export const pendingDocumentsTotalDto = z.strictObject({
  currency: z.string(),
  count: z.number().int().nonnegative(),
  amount: z.string(),
});

/**
 * The expenses that went out without their backing, for the Fiscal Commission (D-69): posted,
 * not cancelled, already dated, oldest first.
 */
export const pendingDocumentsDto = z.strictObject({
  ...printableHeaderFields,
  from: z.iso.date().nullable(),
  to: z.iso.date().nullable(),
  rows: z.array(pendingDocumentRowDto),
  /** One per currency. */
  totals: z.array(pendingDocumentsTotalDto),
  rowCount: z.number().int().nonnegative(),
});
export type PendingDocumentsDto = z.infer<typeof pendingDocumentsDto>;
