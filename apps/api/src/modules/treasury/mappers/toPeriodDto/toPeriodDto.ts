import type { PeriodDto } from "@ancla/contracts";
import { currencyBalanceDto } from "@ancla/contracts";
import type { CashBalance, PeriodCloseRow } from "../../data";

const MONEY_DECIMALS = 4;

export const toCashBalanceDtos = (
  balances: readonly CashBalance[],
): PeriodDto["cashBalances"] =>
  balances.map(({ currency, balance }) => ({
    currency,
    balance: balance.toFixed(MONEY_DECIMALS),
  }));

/** What `cashBalanceAtClose` holds is written by this module: parse it anyway, it is JSON. */
const parseStoredBalances = (value: unknown): PeriodDto["cashBalances"] =>
  currencyBalanceDto.array().parse(value);

interface PeriodView {
  year: number;
  month: number;
  /** The live cash of an open month; a closed one shows what it stored when it closed. */
  liveCash: readonly CashBalance[];
}

/** A month as the books show it: closed with its stored figures, or open with the live cash. */
export function toPeriodDto(
  row: PeriodCloseRow | null,
  { year, month, liveCash }: PeriodView,
): PeriodDto {
  const reopenings = (row?.reopenings ?? []).map((reopening) => ({
    reason: reopening.reason,
    reopenedAt: reopening.reopenedAt.toISOString(),
    reopenedByName: reopening.reopenedBy?.name ?? null,
  }));
  if (row && row.reopenedAt === null) {
    return {
      year,
      month,
      status: "closed",
      closedAt: row.closedAt.toISOString(),
      closedByName: row.closedBy?.name ?? null,
      cashBalances: parseStoredBalances(row.cashBalanceAtClose),
      pendingDepositNote: row.pendingDepositNote,
      reopenings,
    };
  }
  return {
    year,
    month,
    status: "open",
    closedAt: null,
    closedByName: null,
    cashBalances: toCashBalanceDtos(liveCash),
    pendingDepositNote: null,
    reopenings,
  };
}
