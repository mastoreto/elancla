import type {
  CashVoucherDto,
  PendingDocumentsDto,
  TreasuryAccountDto,
  TreasuryLedgerDto,
} from "@ancla/contracts";
import { notFound } from "next/navigation";
import { createServerTreasuryApiClient } from "@/lib/api/createServerTreasuryApiClient";
import { createServerTreasuryPrintablesApiClient } from "@/lib/api/createServerTreasuryPrintablesApiClient";
import { describeTreasuryFailure } from "@/lib/treasury/describeTreasuryFailure";
import type { PrintableOutcome } from "../../types";
import type { PrintPeriod } from "../../utils";

interface LedgerRequest {
  from: string;
  to: string;
  accountId: string | undefined;
}

const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;

/** Each call is an audited extraction (D-17): pages call these only when the user asked for the document. */
export async function loadLedger(
  search: LedgerRequest,
): Promise<PrintableOutcome<TreasuryLedgerDto>> {
  const api = await createServerTreasuryPrintablesApiClient();
  const response = await api.treasury.ledger.$get({
    query: {
      from: search.from,
      to: search.to,
      format: "print",
      ...(search.accountId ? { accountId: search.accountId } : {}),
    },
  });
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) return { ok: false, message: await describeTreasuryFailure(response) };
  return { ok: true, data: await response.json() };
}

export async function loadPendingDocuments(
  period: PrintPeriod,
): Promise<PrintableOutcome<PendingDocumentsDto>> {
  const api = await createServerTreasuryPrintablesApiClient();
  const response = await api.treasury.movements["pending-documents"].$get({
    query: {
      format: "print",
      ...(period.from ? { from: period.from } : {}),
      ...(period.to ? { to: period.to } : {}),
    },
  });
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) return { ok: false, message: await describeTreasuryFailure(response) };
  return { ok: true, data: await response.json() };
}

export async function loadCashVoucher(id: string): Promise<PrintableOutcome<CashVoucherDto>> {
  const api = await createServerTreasuryPrintablesApiClient();
  const response = await api.treasury.movements[":id"].document.$get({
    param: { id },
    query: { format: "print" },
  });
  if (response.status === HTTP_FORBIDDEN || response.status === HTTP_NOT_FOUND) notFound();
  if (!response.ok) return { ok: false, message: await describeTreasuryFailure(response) };
  return { ok: true, data: await response.json() };
}

/** The accounts the book can be narrowed to; the form still works without them. */
export async function loadLedgerAccounts(): Promise<TreasuryAccountDto[]> {
  const api = await createServerTreasuryApiClient();
  const response = await api.treasury.accounts.$get({ query: { includeArchived: "true" } });
  return response.ok ? (await response.json()).items : [];
}
