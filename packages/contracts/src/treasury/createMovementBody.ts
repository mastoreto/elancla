import { z } from "zod";
import { positiveMoneyAmountSchema } from "./moneyAmount";
import {
  MOVEMENT_CONCEPT_MAX_LENGTH,
  MOVEMENT_COUNTERPARTY_MAX_LENGTH,
  MOVEMENT_DESCRIPTION_MAX_LENGTH,
  MOVEMENT_MAX_ATTACHMENTS,
  MOVEMENT_NOTE_MAX_LENGTH,
  MOVEMENT_REFERENCE_MAX_LENGTH,
  MOVEMENT_TAX_ID_MAX_LENGTH,
} from "./movementConstants";
import {
  documentFieldShapes,
  optionalTextSchema,
  paymentMethodSchema,
} from "./movementFields";

const concept = z.string().trim().min(1).max(MOVEMENT_CONCEPT_MAX_LENGTH);
const description = optionalTextSchema(MOVEMENT_DESCRIPTION_MAX_LENGTH).default(
  null,
);
const attachmentMediaFileIds = z
  .array(z.uuid())
  .max(MOVEMENT_MAX_ATTACHMENTS)
  .default([]);

/** The part every income and expense shares. `fundId` null files it under the general fund (D-69). */
const ledgerEntryShape = {
  accountId: z.uuid(),
  fundId: z.uuid().nullable().default(null),
  categoryId: z.uuid(),
  operationDate: z.iso.date(),
  amount: positiveMoneyAmountSchema,
  concept,
  description,
  counterpartyTaxId: optionalTextSchema(MOVEMENT_TAX_ID_MAX_LENGTH).default(
    null,
  ),
  paymentMethod: paymentMethodSchema.nullable().default(null),
  paymentReference: optionalTextSchema(MOVEMENT_REFERENCE_MAX_LENGTH).default(
    null,
  ),
  documentType: documentFieldShapes.documentType.default(null),
  documentNumber: documentFieldShapes.documentNumber.default(null),
  /** Null derives it: pending when the expense has no document type and number, presented otherwise. */
  documentStatus: documentFieldShapes.documentStatus.default(null),
  documentNote: documentFieldShapes.documentNote.default(null),
  billedToOrganization: documentFieldShapes.billedToOrganization.default(false),
  signedByName: documentFieldShapes.signedByName.default(null),
  attachmentMediaFileIds,
};

export const createIncomeBody = z
  .strictObject({
    kind: z.literal("income"),
    ...ledgerEntryShape,
    counterpartyName: optionalTextSchema(
      MOVEMENT_COUNTERPARTY_MAX_LENGTH,
    ).default(null),
    /** Comment of a designated offering (D-44). */
    designationNote: optionalTextSchema(MOVEMENT_NOTE_MAX_LENGTH).default(null),
    isConfidential: z.boolean().default(false),
  })
  .refine((body) => !body.isConfidential || body.designationNote !== null, {
    message: "A confidential designation needs its note",
    path: ["designationNote"],
  });

export const createExpenseBody = z.strictObject({
  kind: z.literal("expense"),
  ...ledgerEntryShape,
  /** Who was paid: mandatory on expenses (D-69). */
  counterpartyName: z
    .string()
    .trim()
    .min(1)
    .max(MOVEMENT_COUNTERPARTY_MAX_LENGTH),
  /** Manual until budgets exist (2.4): an approved ministry budget skips the board's vote. */
  budgetApproved: z.boolean().default(false),
});

export const createAccountTransferBody = z
  .strictObject({
    kind: z.literal("account_transfer"),
    /** The account the money leaves. */
    accountId: z.uuid(),
    toAccountId: z.uuid(),
    fundId: z.uuid().nullable().default(null),
    operationDate: z.iso.date(),
    amount: positiveMoneyAmountSchema,
    concept,
    description,
    attachmentMediaFileIds,
  })
  .refine((body) => body.accountId !== body.toAccountId, {
    message: "The accounts must be different",
    path: ["toAccountId"],
  });

export const createFundTransferBody = z
  .strictObject({
    kind: z.literal("fund_transfer"),
    accountId: z.uuid(),
    fromFundId: z.uuid(),
    toFundId: z.uuid(),
    operationDate: z.iso.date(),
    amount: positiveMoneyAmountSchema,
    concept,
    description,
    attachmentMediaFileIds,
  })
  .refine((body) => body.fromFundId !== body.toFundId, {
    message: "The funds must be different",
    path: ["toFundId"],
  });

export const createMovementBody = z.discriminatedUnion("kind", [
  createIncomeBody,
  createExpenseBody,
  createAccountTransferBody,
  createFundTransferBody,
]);
export type CreateMovementBody = z.infer<typeof createMovementBody>;
export type CreateIncomeBody = z.infer<typeof createIncomeBody>;
export type CreateExpenseBody = z.infer<typeof createExpenseBody>;
export type CreateAccountTransferBody = z.infer<
  typeof createAccountTransferBody
>;
export type CreateFundTransferBody = z.infer<typeof createFundTransferBody>;
