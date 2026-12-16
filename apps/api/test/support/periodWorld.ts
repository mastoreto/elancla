import {
  type ClosePeriodResultDto,
  grant,
  PERMISSIONS,
  type PeriodListDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import type { MovementWorld } from "./movementWorld";
import type { createTreasuryKit } from "./treasuryKit";

type Kit = ReturnType<typeof createTreasuryKit>;

/** A year whose twelve months already ended and that starts after the treasury start date. */
export const PERIOD_YEAR = 2025;
export const NOTE = "Ofrenda del domingo sin depositar";

/**
 * What the period tests share on top of the movement world: people that hold one period permission
 * each, a way to close months, and a `reset()` that leaves no month closed and no account behind
 * (closed months would block the other test files that write to the same church).
 */
export async function createPeriodWorld(kit: Kit, world: MovementWorld) {
  const closer = await kit.cookieFor("period-closer", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.periods.close),
  ]);
  const reopener = await kit.cookieFor("period-reopener", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.periods.reopen),
  ]);
  const yearCloser = await kit.cookieFor("period-year-closer", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.periods.closeYear),
  ]);
  const organizationId = await kit.organizationId();
  const accountIds: string[] = [];

  async function account(
    options: { openingBalance?: string; currency?: string } = {},
  ) {
    const created = await world.newAccount(options);
    accountIds.push(created.id);
    return created;
  }

  function list(year = PERIOD_YEAR, cookie = closer): Promise<Response> {
    return kit.call("GET", `/treasury/periods?year=${year}`, { cookie });
  }

  async function listed(year = PERIOD_YEAR): Promise<PeriodListDto> {
    return (await (await list(year)).json()) as PeriodListDto;
  }

  function close(
    month: number,
    body: Record<string, unknown> = {},
    options: { year?: number; cookie?: string } = {},
  ): Promise<Response> {
    return kit.call(
      "POST",
      `/treasury/periods/${options.year ?? PERIOD_YEAR}/${month}/close`,
      { cookie: options.cookie ?? closer, body },
    );
  }

  /** Closes a month with the pending-deposit note, whatever the cash holds. */
  async function closed(
    month: number,
    year = PERIOD_YEAR,
  ): Promise<ClosePeriodResultDto> {
    const res = await close(month, { pendingDepositNote: NOTE }, { year });
    if (res.status !== 200) {
      throw new Error(`Month was not closed: ${await res.text()}`);
    }
    return (await res.json()) as ClosePeriodResultDto;
  }

  function reopen(
    month: number,
    body: Record<string, unknown> = { reason: "Corregir un depósito" },
    options: { year?: number; cookie?: string } = {},
  ): Promise<Response> {
    return kit.call(
      "POST",
      `/treasury/periods/${options.year ?? PERIOD_YEAR}/${month}/reopen`,
      { cookie: options.cookie ?? reopener, body },
    );
  }

  /**
   * Adds cash accounts that cancel what the church already holds on the last day of the month, so
   * the month can close at zero whatever other runs left behind. Call it after the test's own entries.
   */
  async function zeroTheCash(month: number, year = PERIOD_YEAR): Promise<void> {
    const period = (await listed(year)).periods[month - 1];
    for (const { currency, balance } of period?.cashBalances ?? []) {
      if (Number(balance) === 0) continue;
      await account({
        currency,
        openingBalance: balance.startsWith("-")
          ? balance.slice(1)
          : `-${balance}`,
      });
    }
  }

  async function reset(): Promise<void> {
    await db.fiscalYearClose.deleteMany({ where: { organizationId } });
    await db.periodClose.deleteMany({ where: { organizationId } });
    // One statement: a counter-entry and the entry it cancels leave together.
    await db.movement.deleteMany({ where: { accountId: { in: accountIds } } });
    await db.treasuryAccount.deleteMany({ where: { id: { in: accountIds } } });
    accountIds.length = 0;
  }

  return {
    closer,
    reopener,
    yearCloser,
    organizationId,
    account,
    list,
    listed,
    close,
    closed,
    reopen,
    zeroTheCash,
    reset,
  };
}

export type PeriodWorld = Awaited<ReturnType<typeof createPeriodWorld>>;
