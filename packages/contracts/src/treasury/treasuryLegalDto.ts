import { z } from "zod";

const LEGAL_NAME_MAX_LENGTH = 160;
const TAX_ID_MAX_LENGTH = 20;
const PERSONHOOD_MAX_LENGTH = 40;
const LEGAL_ADDRESS_MAX_LENGTH = 240;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

/** RUT, with the separators people type (dots, dashes, spaces) removed. */
const taxIdSchema = z
  .string()
  .trim()
  .max(TAX_ID_MAX_LENGTH)
  .regex(/^[0-9A-Za-z.\- ]*$/, "Not a valid tax id")
  .transform((value) => {
    const compact = value.replace(/[.\- ]/g, "");
    return compact === "" ? null : compact;
  })
  .nullable();

const legalFields = {
  /** Name as registered, printed in the header of every treasury document. */
  legalName: optionalText(LEGAL_NAME_MAX_LENGTH),
  /** RUT. */
  taxId: taxIdSchema,
  /** Número de personería jurídica. */
  legalPersonhoodNumber: optionalText(PERSONHOOD_MAX_LENGTH),
  legalAddress: optionalText(LEGAL_ADDRESS_MAX_LENGTH),
};

export const treasuryLegalDto = z.strictObject({
  legalName: z.string().nullable(),
  taxId: z.string().nullable(),
  legalPersonhoodNumber: z.string().nullable(),
  legalAddress: z.string().nullable(),
});
export type TreasuryLegalDto = z.infer<typeof treasuryLegalDto>;

/** PUT body: replaces the four fields; an empty text clears one. */
export const updateTreasuryLegalBody = z.strictObject(legalFields);
export type UpdateTreasuryLegalBody = z.infer<typeof updateTreasuryLegalBody>;
