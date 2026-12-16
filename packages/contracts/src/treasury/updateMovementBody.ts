import { z } from "zod";
import {
  MOVEMENT_CONCEPT_MAX_LENGTH,
  MOVEMENT_COUNTERPARTY_MAX_LENGTH,
  MOVEMENT_DESCRIPTION_MAX_LENGTH,
  MOVEMENT_REASON_MAX_LENGTH,
  MOVEMENT_REASON_MIN_LENGTH,
  MOVEMENT_TAX_ID_MAX_LENGTH,
} from "./movementConstants";
import { documentFieldShapes, optionalTextSchema } from "./movementFields";

/** Why the entry changes (RF-05): kept with the previous state. */
const reason = z
  .string()
  .trim()
  .min(MOVEMENT_REASON_MIN_LENGTH)
  .max(MOVEMENT_REASON_MAX_LENGTH);

/** The only fields an edit may touch (D-69); amount, account, currency and date need a void. */
const EDITABLE_FIELDS = [
  "concept",
  "description",
  "counterpartyName",
  "counterpartyTaxId",
  "categoryId",
  "fundId",
  "documentType",
  "documentNumber",
  "documentStatus",
  "documentNote",
  "billedToOrganization",
  "signedByName",
] as const;

/**
 * PATCH body: `reason` and `version` plus the fields to change (an absent field stays). Anything
 * else, e.g. `amount`, is a 400: those entries are voided and registered again.
 */
export const updateMovementBody = z
  .strictObject({
    version: z.number().int().min(1),
    reason,
    concept: z
      .string()
      .trim()
      .min(1)
      .max(MOVEMENT_CONCEPT_MAX_LENGTH)
      .optional(),
    description: optionalTextSchema(MOVEMENT_DESCRIPTION_MAX_LENGTH).optional(),
    counterpartyName: optionalTextSchema(
      MOVEMENT_COUNTERPARTY_MAX_LENGTH,
    ).optional(),
    counterpartyTaxId: optionalTextSchema(
      MOVEMENT_TAX_ID_MAX_LENGTH,
    ).optional(),
    categoryId: z.uuid().optional(),
    fundId: z.uuid().optional(),
    documentType: documentFieldShapes.documentType.optional(),
    documentNumber: documentFieldShapes.documentNumber.optional(),
    documentStatus: documentFieldShapes.documentStatus.optional(),
    documentNote: documentFieldShapes.documentNote.optional(),
    billedToOrganization: documentFieldShapes.billedToOrganization.optional(),
    signedByName: documentFieldShapes.signedByName.optional(),
  })
  .refine(
    (body) => EDITABLE_FIELDS.some((field) => body[field] !== undefined),
    { message: "Nothing to change", path: ["reason"] },
  );
export type UpdateMovementBody = z.infer<typeof updateMovementBody>;
export type EditableMovementField = (typeof EDITABLE_FIELDS)[number];
export const EDITABLE_MOVEMENT_FIELDS = EDITABLE_FIELDS;

export const voidMovementBody = z.strictObject({
  version: z.number().int().min(1),
  reason,
});
export type VoidMovementBody = z.infer<typeof voidMovementBody>;
