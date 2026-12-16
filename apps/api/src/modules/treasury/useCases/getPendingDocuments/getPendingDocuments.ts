import {
  type PendingDocumentRowDto,
  type PendingDocumentsDto,
  type PendingDocumentsQuery,
  PRINTABLE_MAX_ROWS,
} from "@ancla/contracts";
import { db, Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { listPendingDocumentRows } from "../../data";
import { buildPendingDocumentsNumber, ReportTooLargeError } from "../../domain";
import { toPendingDocumentRowDto } from "../../mappers";
import { loadPrintableContext } from "../loadPrintableContext";
import { recordReportExport } from "../recordReportExport";

const MONEY_DECIMALS = 4;

function totalsPerCurrency(
  rows: readonly PendingDocumentRowDto[],
): PendingDocumentsDto["totals"] {
  const byCurrency = new Map<
    string,
    { count: number; amount: Prisma.Decimal }
  >();
  for (const row of rows) {
    const total = byCurrency.get(row.currency) ?? {
      count: 0,
      amount: new Prisma.Decimal(0),
    };
    byCurrency.set(row.currency, {
      count: total.count + 1,
      amount: total.amount.plus(row.amount),
    });
  }
  return [...byCurrency.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, total]) => ({
      currency,
      count: total.count,
      amount: total.amount.toFixed(MONEY_DECIMALS),
    }));
}

/**
 * The expenses that went out with their backing still pending, for the Fiscal Commission
 * (D-69): posted, already dated, not cancelled, oldest first.
 */
export async function getPendingDocuments(
  ctx: AuthenticatedContext,
  query: PendingDocumentsQuery,
): Promise<PendingDocumentsDto> {
  const { clock, header } = await loadPrintableContext(ctx);
  const entries = await listPendingDocumentRows(db, {
    organizationId: ctx.organizationId,
    today: clock.today,
    from: query.from,
    to: query.to,
    limit: PRINTABLE_MAX_ROWS,
  });
  if (entries.length > PRINTABLE_MAX_ROWS) {
    throw new ReportTooLargeError(PRINTABLE_MAX_ROWS);
  }
  const rows = entries.map((entry) =>
    toPendingDocumentRowDto(entry, clock.today),
  );
  const totals = totalsPerCurrency(rows);
  const documentNumber = buildPendingDocumentsNumber(clock.today);
  await recordReportExport(ctx, {
    report: "pending_documents",
    documentNumber,
    parameters: { from: query.from ?? null, to: query.to ?? null },
    format: query.format,
    rowCount: rows.length,
    data: { rows, totals },
  });
  return {
    documentNumber,
    ...header,
    from: query.from ?? null,
    to: query.to ?? null,
    rows,
    totals,
    rowCount: rows.length,
  };
}
