import type { TreasuryCurrencyCode } from "@ancla/contracts";

const LOCALE = "es-UY";

/** "Peso uruguayo" for UYU, from the platform's own currency names; the code if it has none. */
export function currencyName(code: string): string {
  return new Intl.DisplayNames(LOCALE, { type: "currency" }).of(code) ?? code;
}

/** What people write next to an amount; the platform's own symbols differ by locale and engine. */
const SYMBOLS: Record<TreasuryCurrencyCode, string> = {
  UYU: "$U",
  USD: "US$",
  ARS: "$",
  BRL: "R$",
  EUR: "€",
};

function isCatalogCurrency(code: string): code is TreasuryCurrencyCode {
  return code in SYMBOLS;
}

/** The symbol of a catalog currency; the code itself for one outside it. */
export function currencySymbol(code: string): string {
  return isCatalogCurrency(code) ? SYMBOLS[code] : code;
}
