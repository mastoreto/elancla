import type {
  BalanceRowDto,
  MovementTotalsDto,
  TreasuryAccountDto,
  TreasuryAccountKindValue,
} from "@ancla/contracts";
import { formatMoneyCompactAmount } from "@/lib/treasury/formatMoneyCompact";
import { fromScaled, toScaled } from "@/lib/treasury/scaledMoney";
import type { BalanceCard } from "../../types";

const NO_FIGURE = "—";
const CASH_KINDS: readonly TreasuryAccountKindValue[] = ["cash", "safe"];
const BANK_KINDS: readonly TreasuryAccountKindValue[] = ["bank"];

interface BalanceCardsInput {
  accounts: readonly TreasuryAccountDto[];
  /** One row per account and currency, as `GET /treasury/balances` answers. */
  balances: readonly BalanceRowDto[];
  /** What the month earned and spent, per currency. */
  monthTotals: readonly MovementTotalsDto[];
}

/** The sum of the balances of the accounts of some kinds, in one currency (a decimal string). */
function sumBalances(
  input: BalanceCardsInput,
  kinds: readonly TreasuryAccountKindValue[],
  currency: string,
): string {
  const ids = new Set(
    input.accounts.filter((account) => kinds.includes(account.kind)).map((account) => account.id),
  );
  const total = input.balances
    .filter((row) => ids.has(row.id) && row.currency === currency)
    .reduce((sum, row) => sum + toScaled(row.balance), 0n);
  return fromScaled(total);
}

/** The first currency of the accounts is the one the cards lead with; the rest go in the detail. */
function currenciesOf(accounts: readonly TreasuryAccountDto[]): string[] {
  return [...new Set(accounts.map((account) => account.currency))];
}

function otherCurrenciesDetail(
  currencies: readonly string[],
  amountIn: (currency: string) => string,
  fallback: string,
): string {
  const others = currencies
    .slice(1)
    .map((currency) => ({ currency, amount: amountIn(currency) }))
    .filter(({ amount }) => toScaled(amount) !== 0n)
    .map(({ amount, currency }) => `+ ${formatMoneyCompactAmount(amount, currency)}`);
  return others.length > 0 ? others.join(" · ") : fallback;
}

/**
 * The four figures of the summary: cash, bank, what the month earned and its net flow. Money is
 * summed as scaled integers and only written short for the card.
 */
export function buildBalanceCards(input: BalanceCardsInput): BalanceCard[] {
  const currencies = currenciesOf(input.accounts);
  const [primary] = currencies;
  const show = (amount: string | undefined): string =>
    primary && amount !== undefined ? formatMoneyCompactAmount(amount, primary) : NO_FIGURE;
  const month = input.monthTotals.find((total) => total.currency === primary);
  const monthOf = (currency: string) =>
    input.monthTotals.find((total) => total.currency === currency);
  const sumFor = (kinds: readonly TreasuryAccountKindValue[]) => (currency: string) =>
    sumBalances(input, kinds, currency);
  const allKinds: readonly TreasuryAccountKindValue[] = [...CASH_KINDS, ...BANK_KINDS];

  return [
    {
      id: "cash",
      label: "Caja · efectivo",
      value: show(primary ? sumBalances(input, CASH_KINDS, primary) : undefined),
      detail: otherCurrenciesDetail(currencies, sumFor(CASH_KINDS), "Efectivo y caja fuerte"),
      href: "movements",
    },
    {
      id: "bank",
      label: "Banco · cuentas",
      value: show(primary ? sumBalances(input, BANK_KINDS, primary) : undefined),
      detail: otherCurrenciesDetail(currencies, sumFor(BANK_KINDS), "Cuentas bancarias"),
      href: "movements",
    },
    {
      id: "income",
      label: "Ingresos · mes",
      value: show(month?.income ?? (primary ? "0" : undefined)),
      detail: otherCurrenciesDetail(
        currencies,
        (currency) => monthOf(currency)?.income ?? "0",
        month ? `${show(month.expense)} en egresos` : "Sin movimientos este mes",
      ),
      href: "movements",
    },
    {
      id: "net",
      label: "Flujo neto",
      value: show(month?.net ?? (primary ? "0" : undefined)),
      detail: primary
        ? `${show(sumBalances(input, allKinds, primary))} de saldo total`
        : "Sin cuentas todavía",
      href: "reports",
      highlighted: true,
    },
  ];
}
