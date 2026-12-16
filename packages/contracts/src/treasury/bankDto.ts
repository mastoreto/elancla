import { z } from "zod";
import { TREASURY_NAME_MAX_LENGTH } from "./treasuryConstants";

export const bankDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  /** ISO 3166-1 alpha-2. */
  country: z.string().length(2),
  /** True for a bank the church added; false for the suggested catalog of its country. */
  custom: z.boolean(),
});
export type BankDto = z.infer<typeof bankDto>;

export const bankListDto = z.strictObject({ items: z.array(bankDto) });
export type BankListDto = z.infer<typeof bankListDto>;

/** A custom bank always belongs to the church's own country. */
export const createBankBody = z.strictObject({
  name: z.string().trim().min(1).max(TREASURY_NAME_MAX_LENGTH),
});
export type CreateBankBody = z.infer<typeof createBankBody>;
