import {
  AUDIT_ACTIONS,
  type PeriodDto,
  type ReopenPeriodBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import {
  findPeriodCloseRow,
  isFiscalYearClosed,
  lockPeriods,
  reopenPeriodRow,
  sumCashBalances,
} from "../../data";
import {
  FiscalYearClosedError,
  lastDayOfMonth,
  PeriodStateError,
  type YearMonth,
} from "../../domain";
import { toPeriodDto } from "../../mappers";

/**
 * Opens a closed month again (D-46) with its reason; the reopening stays in the month's history and
 * in the audit trail. A month of a fiscal year the assembly closed is final and does not open.
 */
export function reopenPeriod(
  ctx: AuthenticatedContext,
  period: YearMonth,
  { reason }: ReopenPeriodBody,
): Promise<PeriodDto> {
  return withTransaction(db, async (tx) => {
    const { organizationId } = ctx;
    await lockPeriods(tx, organizationId, "exclusive");
    if (await isFiscalYearClosed(tx, organizationId, period.year)) {
      throw new FiscalYearClosedError(period.year);
    }
    const current = await findPeriodCloseRow(
      tx,
      organizationId,
      period.year,
      period.month,
    );
    if (!current || current.reopenedAt !== null) {
      throw new PeriodStateError(
        "period_not_closed",
        "The month is not closed",
      );
    }

    await reopenPeriodRow(tx, {
      periodCloseId: current.id,
      reason,
      reopenedById: ctx.user.id,
    });
    const reopened = await findPeriodCloseRow(
      tx,
      organizationId,
      period.year,
      period.month,
    );
    const liveCash = await sumCashBalances(
      tx,
      organizationId,
      lastDayOfMonth(period),
    );
    const dto = toPeriodDto(reopened, { ...period, liveCash });
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.period.reopened,
      entity: { type: "period", id: current.id },
      before: toPeriodDto(current, { ...period, liveCash: [] }),
      after: dto,
      reason,
      metadata: {
        entityLabel: `${period.year}-${String(period.month).padStart(2, "0")}`,
      },
    });
    return dto;
  });
}
