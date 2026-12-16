export type SearchParams = Record<string, string | string[] | undefined>;

export interface PrintPeriod {
  from: string | undefined;
  to: string | undefined;
}

export interface LedgerSearch extends PrintPeriod {
  accountId: string | undefined;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_PREFIX_LENGTH = 8;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** A real calendar day written `YYYY-MM-DD`; anything else is ignored rather than sent to the API. */
function readDay(value: string | string[] | undefined): string | undefined {
  const day = first(value);
  if (day === undefined || !ISO_DAY.test(day)) return undefined;
  const parsed = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== day
    ? undefined
    : day;
}

export function parsePeriodSearch(params: SearchParams): PrintPeriod {
  return { from: readDay(params.from), to: readDay(params.to) };
}

export function parseLedgerSearch(params: SearchParams): LedgerSearch {
  const accountId = first(params.accountId);
  return {
    ...parsePeriodSearch(params),
    accountId: accountId !== undefined && UUID.test(accountId) ? accountId : undefined,
  };
}

/** The first day of the month `today` falls in: the period the book asks for by default. */
export function firstDayOfMonth(today: string): string {
  return `${today.slice(0, DAY_PREFIX_LENGTH)}01`;
}
