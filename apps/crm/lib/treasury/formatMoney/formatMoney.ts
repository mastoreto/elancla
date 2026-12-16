import { MONEY_SCALE, toScaled } from "../scaledMoney";

const SCALE = MONEY_SCALE;
const CENT = 100n;
const THOUSANDS_SEPARATOR = ".";
const DECIMAL_SEPARATOR = ",";

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR);
}

/** "1.500,50": the amount alone, for tables whose header already names the currency. */
export function formatAmount(amount: string): string {
  const scaled = toScaled(amount);
  const magnitude = scaled < 0n ? -scaled : scaled;
  const cents = (magnitude + SCALE / CENT / 2n) / (SCALE / CENT);
  const whole = groupThousands((cents / CENT).toString());
  const fraction = (cents % CENT).toString().padStart(2, "0");
  const sign = scaled < 0n && cents > 0n ? "-" : "";
  return `${sign}${whole}${DECIMAL_SEPARATOR}${fraction}`;
}

/** "UYU 1.500,50": two decimals on screen (D-69), rounded half away from zero. */
export function formatMoney(amount: string, currency: string): string {
  return `${currency} ${formatAmount(amount)}`;
}
