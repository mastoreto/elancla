import { z } from "zod";
import { currencyCodeSchema } from "./moneyAmount";

export const BALANCE_GROUPINGS = ["account", "fund"] as const;
export type BalanceGrouping = (typeof BALANCE_GROUPINGS)[number];

export const balancesQuery = z.strictObject({
  groupBy: z.enum(BALANCE_GROUPINGS).default("account"),
  /** Balance on this day, included; today when absent. */
  at: z.iso.date().optional(),
  currency: currencyCodeSchema.optional(),
});
export type BalancesQuery = z.infer<typeof balancesQuery>;

export const balanceRowDto = z.strictObject({
  /** The account or fund id, depending on `groupBy`. */
  id: z.uuid(),
  name: z.string(),
  currency: z.string(),
  /** Decimal string with 4 decimals; negative when the entity is overdrawn. */
  balance: z.string(),
});
export type BalanceRowDto = z.infer<typeof balanceRowDto>;

export const currencyBalanceDto = z.strictObject({
  currency: z.string(),
  balance: z.string(),
});

export const balancesDto = z.strictObject({
  groupBy: z.enum(BALANCE_GROUPINGS),
  at: z.iso.date(),
  items: z.array(balanceRowDto),
  /** The sum of the rows, one per currency. */
  totals: z.array(currencyBalanceDto),
});
export type BalancesDto = z.infer<typeof balancesDto>;
