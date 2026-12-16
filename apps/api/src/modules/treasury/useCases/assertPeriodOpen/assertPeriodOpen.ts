import type { Prisma } from "@ancla/db";
import { isFiscalYearClosed, isMonthClosed, lockPeriods } from "../../data";
import {
  FiscalYearClosedError,
  monthOfDay,
  PeriodClosedError,
} from "../../domain";

/**
 * Refuses a change to an entry dated in a closed month or in a closed fiscal year (D-46, D-69).
 * It takes the periods lock shared first, so a close that runs at the same time waits for the
 * write (or the write waits for the close and then sees the month closed).
 */
export async function assertPeriodOpen(
  tx: Prisma.TransactionClient,
  organizationId: string,
  operationDay: string,
): Promise<void> {
  await lockPeriods(tx, organizationId, "shared");
  const { year, month } = monthOfDay(operationDay);
  if (await isFiscalYearClosed(tx, organizationId, year)) {
    throw new FiscalYearClosedError(year);
  }
  if (await isMonthClosed(tx, organizationId, year, month)) {
    throw new PeriodClosedError(year, month);
  }
}
