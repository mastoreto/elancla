const SCALE = 10_000n;
const CENT = 100n;
const THOUSANDS_SEPARATOR = ".";
const DECIMAL_SEPARATOR = ",";

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR);
}

/** The decimal string ("1500.5000") in ten-thousandths, so no float ever touches the amount. */
function toScaled(amount: string): bigint {
  const negative = amount.startsWith("-");
  const [integer = "0", fraction = ""] = amount.replace("-", "").split(".");
  const scaled = BigInt(integer) * SCALE + BigInt(fraction.padEnd(4, "0").slice(0, 4));
  return negative ? -scaled : scaled;
}

/** "UYU 1.500,50": two decimals on screen (D-69), rounded half away from zero. */
export function formatMoney(amount: string, currency: string): string {
  const scaled = toScaled(amount);
  const magnitude = scaled < 0n ? -scaled : scaled;
  const cents = (magnitude + SCALE / CENT / 2n) / (SCALE / CENT);
  const whole = groupThousands((cents / CENT).toString());
  const fraction = (cents % CENT).toString().padStart(2, "0");
  const sign = scaled < 0n && cents > 0n ? "-" : "";
  return `${currency} ${sign}${whole}${DECIMAL_SEPARATOR}${fraction}`;
}
