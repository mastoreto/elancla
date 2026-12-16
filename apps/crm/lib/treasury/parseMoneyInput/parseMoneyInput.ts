/** Up to 15 integer digits and 4 decimals, as the API stores them; a comma or a point separates. */
const MONEY_INPUT = /^-?\d{1,15}([.,]\d{1,4})?$/;

/**
 * The decimal string the API expects ("1500.50") for what a person typed ("1500,50"), or `null`
 * when it is not an amount. Thousands separators are refused: "1.500" would be ambiguous.
 */
export function parseMoneyInput(text: string): string | null {
  const trimmed = text.trim();
  if (!MONEY_INPUT.test(trimmed)) return null;
  return trimmed.replace(",", ".");
}
