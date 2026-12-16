import type { MovementDetailDto, MovementDto, MovementTotalsDto } from "@ancla/contracts";
import { format } from "date-fns";
import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import {
  createServerTreasuryApiClient,
  type ServerTreasuryApiClient,
} from "@/lib/api/createServerTreasuryApiClient";
import { createServerTreasuryPeriodsApiClient } from "@/lib/api/createServerTreasuryPeriodsApiClient";
import type {
  MovementFilters,
  MovementsLookups,
  MovementsPageData,
  RunningBalanceAnchor,
} from "../../types";
import {
  type ClosedPeriods,
  NO_CLOSED_PERIODS,
  parseMovementsView,
  type SearchParams,
  supportsRunningBalance,
  toClosedPeriods,
  yearsOfDates,
} from "../../utils";

const HTTP_FORBIDDEN = 403;
const MAX_API_PAGE = 100;

interface LoadedList {
  items: MovementDto[];
  totals: MovementTotalsDto[];
  hasMore: boolean;
}

/** Pages through the cursor until `rows` entries are in hand (the API gives at most 100 a page). */
async function loadList(
  api: ServerTreasuryApiClient,
  filters: MovementFilters,
  rows: number,
): Promise<LoadedList> {
  const items: MovementDto[] = [];
  let totals: MovementTotalsDto[] = [];
  let cursor: string | null = null;
  do {
    const response = await api.treasury.movements.$get({
      query: {
        ...filters,
        limit: String(Math.min(MAX_API_PAGE, rows - items.length)),
        ...(cursor ? { cursor } : {}),
      },
    });
    if (response.status === HTTP_FORBIDDEN) notFound();
    if (!response.ok) throw new Error(`Could not load the movements (${response.status})`);
    const page = await response.json();
    if (cursor === null) totals = page.totals;
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor !== null && items.length < rows);
  return { items, totals, hasMore: cursor !== null };
}

async function loadLookups(api: ServerTreasuryApiClient): Promise<MovementsLookups> {
  const [accounts, funds, categories] = await Promise.all([
    api.treasury.accounts.$get({ query: { includeArchived: "true" } }),
    api.treasury.funds.$get({ query: { includeArchived: "false" } }),
    api.treasury.categories.$get({ query: { includeArchived: "false" } }),
  ]);
  return {
    accounts: accounts.ok ? (await accounts.json()).items : [],
    funds: funds.ok ? (await funds.json()).items : [],
    categories: categories.ok ? (await categories.json()).items : [],
  };
}

async function loadDetail(
  api: ServerTreasuryApiClient,
  id: string | null,
): Promise<MovementDetailDto | null> {
  if (id === null) return null;
  const response = await api.treasury.movements[":id"].$get({ param: { id } });
  return response.ok ? await response.json() : null;
}

/** The account's balance on the day the list opens from, for the running-balance column. */
async function loadRunningBalance(
  api: ServerTreasuryApiClient,
  filters: MovementFilters,
): Promise<RunningBalanceAnchor | null> {
  if (!supportsRunningBalance(filters) || !filters.accountId) return null;
  const response = await api.treasury.balances.$get({
    query: { groupBy: "account", ...(filters.to ? { at: filters.to } : {}) },
  });
  if (!response.ok) return null;
  const balances = await response.json();
  const row = balances.items.find((item) => item.id === filters.accountId);
  return row ? { balance: row.balance, currency: row.currency, date: balances.at } : null;
}

/**
 * The closed months of the years the list and the open entry fall in. Best effort: when the lists
 * cannot be read nothing shows as locked and the API still refuses the writes.
 */
async function loadClosedPeriods(
  list: LoadedList,
  detail: MovementDetailDto | null,
): Promise<ClosedPeriods> {
  const dates = [...list.items, ...(detail ? [detail] : [])].map((item) => item.operationDate);
  const years = yearsOfDates(dates);
  if (years.length === 0) return NO_CLOSED_PERIODS;
  const api = await createServerTreasuryPeriodsApiClient();
  const responses = await Promise.all(
    years.map((year) => api.treasury.periods.$get({ query: { year: String(year) } })),
  );
  const lists = await Promise.all(
    responses.filter((response) => response.ok).map((response) => response.json()),
  );
  return toClosedPeriods(lists);
}

async function loadCurrentUserId(): Promise<string | null> {
  const response = await (await createServerApiClient()).me.$get();
  return response.ok ? (await response.json()).id : null;
}

/** Everything the movements screen shows, read on the server from the treasury API. */
export async function loadMovementsPage(params: SearchParams): Promise<MovementsPageData> {
  const view = parseMovementsView(params);
  const api = await createServerTreasuryApiClient();
  const [list, lookups, detail, runningBalance, currentUserId] = await Promise.all([
    loadList(api, view.filters, view.rows),
    loadLookups(api),
    loadDetail(api, view.detailId),
    loadRunningBalance(api, view.filters),
    loadCurrentUserId(),
  ]);
  const closedPeriods = await loadClosedPeriods(list, detail);
  return {
    view,
    ...list,
    lookups,
    detail,
    runningBalance,
    currentUserId,
    closedPeriods,
    today: format(new Date(), "yyyy-MM-dd"),
  };
}
