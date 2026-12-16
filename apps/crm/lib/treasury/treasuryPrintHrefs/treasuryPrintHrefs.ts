import { getChurchRoutePath } from "@/lib/church";

const PRINT_SEGMENT = "print";

interface LedgerPrintSelection {
  from?: string | undefined;
  to?: string | undefined;
  accountId?: string | undefined;
}

function withQuery(path: string, params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** The treasury book of a period; without both days the page asks for the period. */
export function ledgerPrintHref(selection: LedgerPrintSelection = {}): string {
  const params = new URLSearchParams();
  if (selection.from && selection.to) {
    params.set("from", selection.from);
    params.set("to", selection.to);
  }
  if (selection.accountId) params.set("accountId", selection.accountId);
  return withQuery(getChurchRoutePath("movements", PRINT_SEGMENT, "ledger"), params);
}

/** The cash voucher of one entry. */
export function voucherPrintHref(movementId: string): string {
  return getChurchRoutePath("movements", PRINT_SEGMENT, "voucher", movementId);
}

/** The expenses whose backing is still pending, optionally within a period. */
export function pendingDocumentsPrintHref(
  period: { from?: string | undefined; to?: string | undefined } = {},
): string {
  const params = new URLSearchParams();
  if (period.from) params.set("from", period.from);
  if (period.to) params.set("to", period.to);
  return withQuery(getChurchRoutePath("movements", PRINT_SEGMENT, "pending-documents"), params);
}
