import type { PeriodListDto, PeriodListQuery } from "@ancla/contracts";
import { MONTHS_IN_YEAR } from "@ancla/contracts";
import { db } from "@ancla/db";
import {
  type CashBalance,
  findFiscalYearCloseRow,
  listPeriodCloseRows,
  sumCashBalances,
} from "../../data";
import { lastDayOfMonth } from "../../domain";
import { toFiscalYearCloseDto, toPeriodDto } from "../../mappers";
import { loadTreasuryClock } from "../loadTreasuryClock";

const MONTHS = Array.from({ length: MONTHS_IN_YEAR }, (_, index) => index + 1);

/**
 * The twelve months of a year as the books stand (D-46, D-69). An open month that already ended
 * shows the cash it would close with, so the screen can warn before the close is asked for.
 */
export async function listPeriods(
  organizationId: string,
  query: PeriodListQuery,
): Promise<PeriodListDto> {
  const clock = await loadTreasuryClock(db, organizationId);
  const year = query.year ?? clock.year;
  const [rows, fiscalYear] = await Promise.all([
    listPeriodCloseRows(db, organizationId, year),
    findFiscalYearCloseRow(db, organizationId, year),
  ]);
  const periods = await Promise.all(
    MONTHS.map(async (month) => {
      const row = rows.find((candidate) => candidate.month === month) ?? null;
      const lastDay = lastDayOfMonth({ year, month });
      const isClosed = row !== null && row.reopenedAt === null;
      const hasBooks = lastDay >= clock.startDate && lastDay < clock.today;
      const liveCash: CashBalance[] =
        !isClosed && hasBooks
          ? await sumCashBalances(db, organizationId, lastDay)
          : [];
      return toPeriodDto(row, { year, month, liveCash });
    }),
  );
  return {
    year,
    periods,
    fiscalYearClose: fiscalYear ? toFiscalYearCloseDto(fiscalYear) : null,
  };
}
