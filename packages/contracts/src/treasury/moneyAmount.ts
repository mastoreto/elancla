import { z } from "zod";

/** Up to 15 integer digits and 4 decimals: what `Decimal(19,4)` stores. */
const MONEY_PATTERN = /^-?\d{1,15}(\.\d{1,4})?$/;

/** Money travels as a decimal string, never as a float (the cents of a float drift). */
export const moneyAmountSchema = z
  .string()
  .regex(MONEY_PATTERN, "Not a valid amount");

/** An amount that cannot be negative, e.g. a movement amount. */
export const positiveMoneyAmountSchema = moneyAmountSchema.refine(
  (value) => !value.startsWith("-") && Number(value) > 0,
  "The amount must be greater than zero",
);

/** An ISO 4217 code in capitals. Whether it is enabled is checked against the organization. */
export const currencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, "Not a currency code");
