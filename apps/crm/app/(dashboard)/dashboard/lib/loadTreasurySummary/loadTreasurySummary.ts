import { format, startOfMonth } from "date-fns";
import {
  createServerTreasuryApiClient,
  type ServerTreasuryApiClient,
} from "@/lib/api/createServerTreasuryApiClient";
import type { BalanceCard, FundBalance, PendingApproval, RecentMovement } from "../../types";
import {
  buildBalanceCards,
  buildFundBalances,
  toPendingApprovals,
  toRecentMovements,
} from "../../utils";

const ISO_DAY = "yyyy-MM-dd";
/** Counters-entries and transfers are skipped, so ask for more than the card shows. */
const RECENT_FETCH = "20";
const PENDING_FETCH = "20";

/** The summary must never break because of a card: a role without the permission, or any failure, gives `null`. */
async function safely<Result>(load: () => Promise<Result | null>): Promise<Result | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

export interface BalanceSummary {
  cards: BalanceCard[];
  /** One line per fund and currency; empty when the fund balances could not be read. */
  funds: FundBalance[];
}

/**
 * Cash, bank and the month's flow, from the accounts' balances and the month's totals, plus what
 * each fund holds (the general fund and each ministry's money, D-49).
 */
export function loadBalanceCards(): Promise<BalanceSummary | null> {
  return safely(async () => {
    const api = await createServerTreasuryApiClient();
    const now = new Date();
    const [accounts, balances, fundBalances, month] = await Promise.all([
      api.treasury.accounts.$get({ query: { includeArchived: "false" } }),
      api.treasury.balances.$get({ query: { groupBy: "account" } }),
      api.treasury.balances.$get({ query: { groupBy: "fund" } }),
      api.treasury.movements.$get({
        query: {
          from: format(startOfMonth(now), ISO_DAY),
          to: format(now, ISO_DAY),
          limit: "1",
        },
      }),
    ]);
    if (!accounts.ok || !balances.ok || !month.ok) return null;
    const cards = buildBalanceCards({
      accounts: (await accounts.json()).items,
      balances: (await balances.json()).items,
      monthTotals: (await month.json()).totals,
    });
    const funds = fundBalances.ok ? buildFundBalances((await fundBalances.json()).items) : [];
    return { cards, funds };
  });
}

async function listMovements(
  api: ServerTreasuryApiClient,
  query: { status: "posted" | "pending_approval"; limit: string; to?: string },
) {
  const response = await api.treasury.movements.$get({ query });
  return response.ok ? await response.json() : null;
}

/** The newest incomes and expenses that already count (a future date is not recent). */
export function loadRecentMovements(): Promise<RecentMovement[] | null> {
  return safely(async () => {
    const api = await createServerTreasuryApiClient();
    const page = await listMovements(api, {
      status: "posted",
      limit: RECENT_FETCH,
      to: format(new Date(), ISO_DAY),
    });
    return page ? toRecentMovements(page.items) : null;
  });
}

export interface PendingApprovals {
  items: PendingApproval[];
  /** There are more than the list holds. */
  hasMore: boolean;
}

export function loadPendingApprovals(): Promise<PendingApprovals | null> {
  return safely(async () => {
    const api = await createServerTreasuryApiClient();
    const page = await listMovements(api, { status: "pending_approval", limit: PENDING_FETCH });
    return page
      ? { items: toPendingApprovals(page.items), hasMore: page.nextCursor !== null }
      : null;
  });
}
