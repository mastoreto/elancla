const compactDay = (day: string): string => day.replaceAll("-", "");

/**
 * The treasury book has no correlative of its own: a period is printed again and again and each
 * print must read the same, so the number names the period.
 */
export function buildLedgerNumber(from: string, to: string): string {
  return `LT-${compactDay(from)}-${compactDay(to)}`;
}

/** The list for the Fiscal Commission is a photograph of a day: it is numbered with that day. */
export function buildPendingDocumentsNumber(issueDate: string): string {
  return `CF-${compactDay(issueDate)}`;
}
