import { z } from "zod";
import { TREASURY_CURRENCY_CODES } from "./treasuryConstants";

const currencyCodeEnum = z.enum(TREASURY_CURRENCY_CODES);

export const treasuryCurrenciesDto = z.strictObject({
  /** Every currency the church can enable, in display order. */
  available: z.array(currencyCodeEnum),
  /** The ones the organization uses; accounts and movements are denominated in these (D-18). */
  enabled: z.array(z.string()),
});
export type TreasuryCurrenciesDto = z.infer<typeof treasuryCurrenciesDto>;

/** PUT body: the full set to enable. There is no exchange rate or rounding (D-69). */
export const updateTreasuryCurrenciesBody = z.strictObject({
  enabled: z
    .array(currencyCodeEnum)
    .min(1)
    .refine(
      (codes) => new Set(codes).size === codes.length,
      "Repeated currency",
    ),
});
export type UpdateTreasuryCurrenciesBody = z.infer<
  typeof updateTreasuryCurrenciesBody
>;
