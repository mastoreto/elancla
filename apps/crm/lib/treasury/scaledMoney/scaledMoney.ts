const MONEY_DECIMALS = 4;

/** Ten-thousandths: the scale of `Decimal(19,4)`, so no float ever touches an amount. */
export const MONEY_SCALE = 10n ** BigInt(MONEY_DECIMALS);

/** The decimal string ("1500.5000", "-3") in ten-thousandths. */
export function toScaled(amount: string): bigint {
  const negative = amount.startsWith("-");
  const [integer = "0", fraction = ""] = amount.replace("-", "").split(".");
  const scaled =
    BigInt(integer) * MONEY_SCALE +
    BigInt(fraction.padEnd(MONEY_DECIMALS, "0").slice(0, MONEY_DECIMALS));
  return negative ? -scaled : scaled;
}

/** Ten-thousandths back to the API's decimal string with 4 decimals. */
export function fromScaled(scaled: bigint): string {
  const magnitude = scaled < 0n ? -scaled : scaled;
  const integer = magnitude / MONEY_SCALE;
  const fraction = (magnitude % MONEY_SCALE).toString().padStart(MONEY_DECIMALS, "0");
  return `${scaled < 0n ? "-" : ""}${integer}.${fraction}`;
}
