import {
  AUDIT_ACTIONS,
  type CloseFiscalYearBody,
  type FiscalYearCloseDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import {
  createFiscalYearCloseRow,
  findFiscalYearCloseRow,
  listPeriodCloseRows,
  lockPeriods,
} from "../../data";
import {
  AssemblyDateInFutureError,
  MovementBeforeStartDateError,
  monthsRequiredToCloseYear,
  PeriodStateError,
} from "../../domain";
import { toFiscalYearCloseDto } from "../../mappers";
import { loadTreasuryClock } from "../loadTreasuryClock";

/**
 * Records that the assembly approved the balance of a year (D-69): with its date and the reference of
 * the minutes. Every month of the year must be closed first. The close is final: no month of the
 * year opens again and nothing dated in it is written.
 */
export function closeFiscalYear(
  ctx: AuthenticatedContext,
  year: number,
  body: CloseFiscalYearBody,
): Promise<FiscalYearCloseDto> {
  return withTransaction(db, async (tx) => {
    const { organizationId } = ctx;
    await lockPeriods(tx, organizationId, "exclusive");
    const clock = await loadTreasuryClock(tx, organizationId);
    const required = monthsRequiredToCloseYear(year, clock.startDate);
    if (required.length === 0) {
      throw new MovementBeforeStartDateError(clock.startDate);
    }
    if (await findFiscalYearCloseRow(tx, organizationId, year)) {
      throw new PeriodStateError(
        "fiscal_year_already_closed",
        `The fiscal year ${year} is already closed`,
      );
    }
    if (body.assemblyDate > clock.today) throw new AssemblyDateInFutureError();

    const closed = new Set(
      (await listPeriodCloseRows(tx, organizationId, year))
        .filter((row) => row.reopenedAt === null)
        .map((row) => row.month),
    );
    const open = required.filter((month) => !closed.has(month));
    if (open.length > 0) {
      throw new PeriodStateError(
        "months_not_closed",
        `Close these months of ${year} first: ${open.join(", ")}`,
      );
    }

    const row = await createFiscalYearCloseRow(tx, {
      organizationId,
      year,
      assemblyDate: body.assemblyDate,
      minutesReference: body.minutesReference,
      recordedById: ctx.user.id,
    });
    const dto = toFiscalYearCloseDto(row);
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.fiscalYear.closed,
      entity: { type: "fiscalYear", id: row.id },
      after: dto,
      metadata: { entityLabel: String(year) },
    });
    return dto;
  });
}
