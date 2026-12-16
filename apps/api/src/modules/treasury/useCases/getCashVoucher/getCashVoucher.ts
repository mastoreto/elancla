import type { CashVoucherDto, CashVoucherQuery } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { findPrintableEntryRow } from "../../data";
import { VoucherNotAvailableError } from "../../domain";
import { toCashVoucherEntryDto } from "../../mappers";
import { loadPrintableContext } from "../loadPrintableContext";
import { recordReportExport } from "../recordReportExport";

/**
 * The cash voucher of one income or expense (D-69): who signed it, how it was paid, the backing.
 * Its number is the code of the entry, already a gap-free correlative. A transfer, a cancelled
 * entry, a counter-entry or an expense still waiting for the board has none.
 */
export async function getCashVoucher(
  ctx: AuthenticatedContext,
  id: string,
  query: CashVoucherQuery,
): Promise<CashVoucherDto> {
  const row = await findPrintableEntryRow(db, ctx.organizationId, id);
  if (!row) throw new NotFoundError("The movement was not found");
  const isCountedIncomeOrExpense =
    (row.kind === "INCOME" || row.kind === "EXPENSE") &&
    row.status === "POSTED" &&
    row.voidedAt === null &&
    row.voidsMovementId === null;
  if (!isCountedIncomeOrExpense) throw new VoucherNotAvailableError();
  const { header } = await loadPrintableContext(ctx);
  const entry = toCashVoucherEntryDto(row);
  await recordReportExport(ctx, {
    report: "cash_voucher",
    documentNumber: row.code,
    parameters: { movementId: row.id },
    format: query.format,
    rowCount: 1,
    data: entry,
    entity: { type: "movement", id: row.id },
  });
  return { documentNumber: row.code, ...header, entry };
}
