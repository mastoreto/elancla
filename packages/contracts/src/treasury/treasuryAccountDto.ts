import { z } from "zod";
import { currencyCodeSchema, moneyAmountSchema } from "./moneyAmount";
import {
  TREASURY_ACCOUNT_KINDS,
  TREASURY_ACCOUNT_NUMBER_MAX_LENGTH,
  TREASURY_HOLDER_MAX_LENGTH,
  TREASURY_NAME_MAX_LENGTH,
} from "./treasuryConstants";

export const treasuryAccountDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum(TREASURY_ACCOUNT_KINDS),
  bankId: z.uuid().nullable(),
  bankName: z.string().nullable(),
  number: z.string().nullable(),
  holder: z.string().nullable(),
  currency: z.string(),
  /** Decimal string with 4 decimals, e.g. "1500.0000". */
  openingBalance: z.string(),
  version: z.number().int(),
  archivedAt: z.iso.datetime().nullable(),
});
export type TreasuryAccountDto = z.infer<typeof treasuryAccountDto>;

export const treasuryAccountListDto = z.strictObject({
  items: z.array(treasuryAccountDto),
});
export type TreasuryAccountListDto = z.infer<typeof treasuryAccountListDto>;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .default(null);

const editableFields = {
  name: z.string().trim().min(1).max(TREASURY_NAME_MAX_LENGTH),
  bankId: z.uuid().nullable().default(null),
  number: optionalText(TREASURY_ACCOUNT_NUMBER_MAX_LENGTH),
  holder: optionalText(TREASURY_HOLDER_MAX_LENGTH),
  openingBalance: moneyAmountSchema.default("0"),
};

type BankFields = { bankId: string | null; number: string | null };

/** A bank account names its bank; cash and safe have neither a bank nor an account number. */
function bankFieldsMatchKind(
  kind: (typeof TREASURY_ACCOUNT_KINDS)[number],
  fields: BankFields,
): boolean {
  if (kind === "bank") return fields.bankId !== null;
  return fields.bankId === null && fields.number === null;
}

const BANK_FIELDS_MESSAGE =
  "A bank account needs a bank; cash and safe accounts have neither bank nor number";

/** Create body. The kind and the currency are fixed once the account exists. */
export const createTreasuryAccountBody = z
  .strictObject({
    kind: z.enum(TREASURY_ACCOUNT_KINDS),
    currency: currencyCodeSchema,
    ...editableFields,
  })
  .refine((body) => bankFieldsMatchKind(body.kind, body), {
    message: BANK_FIELDS_MESSAGE,
    path: ["bankId"],
  });
export type CreateTreasuryAccountBody = z.infer<
  typeof createTreasuryAccountBody
>;

/** PATCH body: the editable fields plus the `version` read (409 `stale_version`). */
export const updateTreasuryAccountBody = z.strictObject({
  ...editableFields,
  version: z.number().int().min(1),
});
export type UpdateTreasuryAccountBody = z.infer<
  typeof updateTreasuryAccountBody
>;

export const archiveBody = z.strictObject({ version: z.number().int().min(1) });
export type ArchiveBody = z.infer<typeof archiveBody>;

export const treasuryListQuery = z.object({
  /** Archived rows are hidden unless asked for. */
  includeArchived: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});
export type TreasuryListQuery = z.infer<typeof treasuryListQuery>;
