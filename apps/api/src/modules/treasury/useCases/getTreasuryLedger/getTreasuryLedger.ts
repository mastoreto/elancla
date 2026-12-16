import {
  PRINTABLE_MAX_ROWS,
  type TreasuryLedgerDto,
  type TreasuryLedgerQuery,
} from "@ancla/contracts";
import { db, Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { listAccountRows, listLedgerEntryRows, sumBalances } from "../../data";
import {
  buildLedgerNumber,
  dayBefore,
  ReportTooLargeError,
  summarizeLedger,
} from "../../domain";
import { toLedgerAccountDtos } from "../../mappers";
import { loadPrintableContext } from "../loadPrintableContext";
import { recordReportExport } from "../recordReportExport";

/**
 * The treasury book of a period (D-69): per cash, safe and bank account, the balance the day
 * before, the entries that counted with the running balance, and the closing balance, per
 * currency. It reads one snapshot, so the closing balance equals the balance of `to`.
 */
export async function getTreasuryLedger(
  ctx: AuthenticatedContext,
  query: TreasuryLedgerQuery,
): Promise<TreasuryLedgerDto> {
  const { header } = await loadPrintableContext(ctx);
  const { accounts, openingBefore, entries } = await db.$transaction(
    async (tx) => {
      const every = await listAccountRows(tx, ctx.organizationId, true);
      const accounts = query.accountId
        ? every.filter((account) => account.id === query.accountId)
        : every;
      if (accounts.length === 0 && query.accountId) {
        throw new NotFoundError("The account was not found");
      }
      const sums = await sumBalances(tx, {
        organizationId: ctx.organizationId,
        by: "accountId",
        at: dayBefore(query.from),
      });
      const entries = await listLedgerEntryRows(tx, {
        organizationId: ctx.organizationId,
        from: query.from,
        to: query.to,
        accountId: query.accountId,
        limit: PRINTABLE_MAX_ROWS,
      });
      return {
        accounts,
        openingBefore: new Map<string, Prisma.Decimal>(
          sums.map((sum) => [sum.id, sum.balance]),
        ),
        entries,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
  if (entries.length > PRINTABLE_MAX_ROWS) {
    throw new ReportTooLargeError(PRINTABLE_MAX_ROWS);
  }
  const pages = toLedgerAccountDtos({
    accounts,
    openingBefore,
    entries,
    keepEmpty: query.accountId !== undefined,
  });
  const { sections, totals } = summarizeLedger(pages);
  const rowCount = pages.reduce((sum, page) => sum + page.rows.length, 0);
  const documentNumber = buildLedgerNumber(query.from, query.to);
  await recordReportExport(ctx, {
    report: "treasury_ledger",
    documentNumber,
    parameters: {
      from: query.from,
      to: query.to,
      accountId: query.accountId ?? null,
    },
    format: query.format,
    rowCount,
    data: { sections, totals },
  });
  return {
    documentNumber,
    ...header,
    from: query.from,
    to: query.to,
    sections,
    totals,
    rowCount,
  };
}
