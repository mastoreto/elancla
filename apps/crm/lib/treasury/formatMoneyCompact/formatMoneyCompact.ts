import { formatMoneyCompact } from "@/lib/format-money";
import { fromScaled, toScaled } from "../scaledMoney";

const MINUS = "−";

/**
 * "UYU 185 mil" for a card: the same short style as the boards, from the API's decimal string.
 * The figure is rounded for reading, so it is display only, never a value to compute with.
 */
export function formatMoneyCompactAmount(amount: string, currency: string): string {
  const scaled = toScaled(amount);
  const magnitude = scaled < 0n ? -scaled : scaled;
  const text = formatMoneyCompact(Number(fromScaled(magnitude)), currency);
  return scaled < 0n ? `${MINUS}${text}` : text;
}
