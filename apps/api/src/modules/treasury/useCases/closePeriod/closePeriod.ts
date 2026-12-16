import {
  AUDIT_ACTIONS,
  type ClosePeriodBody,
  type ClosePeriodResultDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import {
  findPeriodCloseRow,
  isFiscalYearClosed,
  listPendingApprovalCodes,
  lockPeriods,
  saveClosedPeriodRow,
  sumCashBalances,
} from "../../data";
import {
  FiscalYearClosedError,
  lastDayOfMonth,
  MovementBeforeStartDateError,
  PendingApprovalsInPeriodError,
  PendingDepositNoteRequiredError,
  PeriodStateError,
  type YearMonth,
} from "../../domain";
import { toCashBalanceDtos, toPeriodDto } from "../../mappers";
import { loadTreasuryClock } from "../loadTreasuryClock";

const labelOf = ({ year, month }: YearMonth): string =>
  `${year}-${String(month).padStart(2, "0")}`;

const firstDayOfMonth = (period: YearMonth): string => `${labelOf(period)}-01`;

/**
 * Closes a month (D-46): from then on nothing dated in it is written, edited, voided or voted. A
 * month still running cannot be closed. When the cash and the safe do not end at zero the close
 * needs a note on the offering still to deposit (D-69) and the answer carries the warning.
 */
export function closePeriod(
  ctx: AuthenticatedContext,
  period: YearMonth,
  body: ClosePeriodBody,
): Promise<ClosePeriodResultDto> {
  return withTransaction(db, async (tx) => {
    const { organizationId } = ctx;
    await lockPeriods(tx, organizationId, "exclusive");
    const clock = await loadTreasuryClock(tx, organizationId);
    const lastDay = lastDayOfMonth(period);
    if (lastDay < clock.startDate) {
      throw new MovementBeforeStartDateError(clock.startDate);
    }
    if (lastDay >= clock.today) {
      throw new PeriodStateError(
        "period_not_over",
        `${labelOf(period)} has not ended yet`,
      );
    }
    if (await isFiscalYearClosed(tx, organizationId, period.year)) {
      throw new FiscalYearClosedError(period.year);
    }
    const previous = await findPeriodCloseRow(
      tx,
      organizationId,
      period.year,
      period.month,
    );
    if (previous && previous.reopenedAt === null) {
      throw new PeriodStateError(
        "period_already_closed",
        `${labelOf(period)} is already closed`,
      );
    }

    const pendingApprovals = await listPendingApprovalCodes(
      tx,
      organizationId,
      { from: firstDayOfMonth(period), to: lastDay },
    );
    if (pendingApprovals.length > 0) {
      throw new PendingApprovalsInPeriodError(pendingApprovals);
    }

    const cash = await sumCashBalances(tx, organizationId, lastDay);
    const cashLeft = toCashBalanceDtos(
      cash.filter((entry) => !entry.balance.isZero()),
    );
    const note = body.pendingDepositNote;
    if (cashLeft.length > 0 && !note) {
      throw new PendingDepositNoteRequiredError(
        cashLeft
          .map((entry) => `${entry.currency} ${entry.balance}`)
          .join(", "),
      );
    }

    const row = await saveClosedPeriodRow(
      tx,
      { organizationId, ...period },
      {
        closedById: ctx.user.id,
        cashBalanceAtClose: toCashBalanceDtos(cash),
        pendingDepositNote: note,
      },
    );
    const dto = toPeriodDto(row, { ...period, liveCash: [] });
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.period.closed,
      entity: { type: "period", id: row.id },
      before: previous
        ? toPeriodDto(previous, { ...period, liveCash: [] })
        : undefined,
      after: dto,
      metadata: { entityLabel: labelOf(period), cashLeft },
    });
    return {
      period: dto,
      warnings:
        cashLeft.length > 0
          ? [{ code: "cash_not_zero", balances: cashLeft }]
          : [],
    };
  });
}
