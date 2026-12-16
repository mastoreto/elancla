import { z } from "zod";
import {
  MOVEMENT_DOCUMENT_NUMBER_MAX_LENGTH,
  MOVEMENT_DOCUMENT_STATUSES,
  MOVEMENT_DOCUMENT_TYPES,
  MOVEMENT_NOTE_MAX_LENGTH,
  MOVEMENT_PAYMENT_METHODS,
} from "./movementConstants";

/** Free text that arrives empty when the field is left blank: stored as `null`. */
export const optionalTextSchema = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

export const paymentMethodSchema = z.enum(MOVEMENT_PAYMENT_METHODS);
export const documentTypeSchema = z.enum(MOVEMENT_DOCUMENT_TYPES);
export const documentStatusSchema = z.enum(MOVEMENT_DOCUMENT_STATUSES);

/** The backing of a movement (D-69): what it is, its number and whether it was handed in. */
export const documentFieldShapes = {
  documentType: documentTypeSchema.nullable(),
  documentNumber: optionalTextSchema(MOVEMENT_DOCUMENT_NUMBER_MAX_LENGTH),
  documentStatus: documentStatusSchema.nullable(),
  /** Why the document is still pending. */
  documentNote: optionalTextSchema(MOVEMENT_NOTE_MAX_LENGTH),
  /** The invoice carries the church's RUT (otherwise it is a final-consumer one). */
  billedToOrganization: z.boolean(),
  /** Who signed the cash voucher. */
  signedByName: optionalTextSchema(MOVEMENT_DOCUMENT_NUMBER_MAX_LENGTH * 2),
};
