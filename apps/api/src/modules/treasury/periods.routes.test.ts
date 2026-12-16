import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import type { ClosePeriodResultDto, PeriodDto } from "@ancla/contracts";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import {
  createPeriodWorld,
  NOTE,
  PERIOD_YEAR,
  type PeriodWorld,
} from "../../../test/support/periodWorld";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();
let world: MovementWorld;
let periods: PeriodWorld;

beforeAll(async () => {
  world = await createMovementWorld(kit);
  periods = await createPeriodWorld(kit, world);
});

afterEach(() => periods.reset());

afterAll(async () => {
  await periods.reset();
  await kit.cleanup();
});

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

describe("GET /treasury/periods", () => {
  test("lists the twelve months of the year, January first, all open at the start", async () => {
    const body = await periods.listed();
    expect(body.year).toBe(PERIOD_YEAR);
    expect(body.periods.map((period) => period.month)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(body.periods.every((period) => period.status === "open")).toBe(true);
    expect(body.fiscalYearClose).toBeNull();
  });

  test("an open month that ended shows the cash it would close with", async () => {
    const cash = await periods.account({ openingBalance: "500" });
    const before = (await periods.listed()).periods[2]?.cashBalances ?? [];
    await world.registered(
      world.incomeBody(cash.id, { operationDate: "2025-03-10", amount: "70" }),
    );
    const after = (await periods.listed()).periods[2]?.cashBalances ?? [];
    const uyu = (balances: typeof after) =>
      Number(balances.find((entry) => entry.currency === "UYU")?.balance);
    expect(uyu(after) - uyu(before)).toBe(70);
  });

  test("defaults to the current year and rejects a year out of range", async () => {
    const current = await kit.call("GET", "/treasury/periods", {
      cookie: periods.closer,
    });
    expect(current.status).toBe(200);
    expect(((await current.json()) as { year: number }).year).toBe(
      new Date().getFullYear(),
    );
    expect((await periods.list(1999)).status).toBe(400);
  });
});

describe("POST /treasury/periods/:year/:month/close", () => {
  test("closes a month whose cash ended at zero, without warnings, and audits it", async () => {
    await periods.account({ openingBalance: "100" });
    await periods.zeroTheCash(3);

    const res = await periods.close(3);
    expect(res.status).toBe(200);
    const { period, warnings } = (await res.json()) as ClosePeriodResultDto;
    expect(warnings).toEqual([]);
    expect(period).toMatchObject({
      year: PERIOD_YEAR,
      month: 3,
      status: "closed",
      pendingDepositNote: null,
      reopenings: [],
    });
    expect(period.closedAt).not.toBeNull();
    expect(
      period.cashBalances.every((entry) => Number(entry.balance) === 0),
    ).toBe(true);

    const listed = (await periods.listed()).periods[2] as PeriodDto;
    expect(listed.status).toBe("closed");
    const rows = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(rows.map((row) => row.action)).toEqual(["period.closed"]);
    expect(rows[0]?.after).toMatchObject({ month: 3, status: "closed" });
  });

  test("cash that does not end at zero needs the pending-deposit note and comes back as a warning", async () => {
    await periods.account({ openingBalance: "500" });

    const refused = await periods.close(4);
    expect(refused.status).toBe(400);
    expect(await codeOf(refused)).toBe("pending_deposit_note_required");
    expect((await periods.listed()).periods[3]?.status).toBe("open");

    const res = await periods.close(4, { pendingDepositNote: NOTE });
    expect(res.status).toBe(200);
    const { period, warnings } = (await res.json()) as ClosePeriodResultDto;
    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.code).toBe("cash_not_zero");
    expect(
      warnings[0]?.balances.some(
        (entry) => entry.currency === "UYU" && Number(entry.balance) >= 500,
      ),
    ).toBe(true);
    expect(period.pendingDepositNote).toBe(NOTE);
    expect((await periods.listed()).periods[3]?.pendingDepositNote).toBe(NOTE);
  });

  test("the stored cash does not move when entries are registered later in another month", async () => {
    const cash = await periods.account({ openingBalance: "200" });
    const { period } = await periods.closed(5);
    await world.registered(
      world.incomeBody(cash.id, { operationDate: "2025-08-01", amount: "30" }),
    );
    const listed = (await periods.listed()).periods[4] as PeriodDto;
    expect(listed.cashBalances).toEqual(period.cashBalances);
  });

  test("a month that has not ended cannot be closed", async () => {
    const now = new Date();
    const current = await periods.close(
      now.getMonth() + 1,
      { pendingDepositNote: NOTE },
      { year: now.getFullYear() },
    );
    expect(current.status).toBe(409);
    expect(await codeOf(current)).toBe("period_not_over");
    const future = await periods.close(
      1,
      { pendingDepositNote: NOTE },
      { year: now.getFullYear() + 1 },
    );
    expect(future.status).toBe(409);
    expect(await codeOf(future)).toBe("period_not_over");
  });

  test("a closed month cannot be closed again, and months before the start date do not exist", async () => {
    await periods.closed(6);
    const again = await periods.close(6, { pendingDepositNote: NOTE });
    expect(again.status).toBe(409);
    expect(await codeOf(again)).toBe("period_already_closed");

    const early = await periods.close(
      12,
      { pendingDepositNote: NOTE },
      { year: 2023 },
    );
    expect(early.status).toBe(400);
    expect(await codeOf(early)).toBe("before_start_date");
  });

  test("a month with an expense still waiting for the board cannot close until it is decided", async () => {
    const account = await periods.account({ openingBalance: "300" });
    const pending = await world.registered(
      world.expenseBody(account.id, { operationDate: "2025-07-10" }),
    );
    expect(pending.status).toBe("pending_approval");

    const refused = await periods.close(7, { pendingDepositNote: NOTE });
    expect(refused.status).toBe(409);
    const problem = (await refused.json()) as { code: string; detail?: string };
    expect(problem.code).toBe("pending_approvals_in_period");
    expect(JSON.stringify(problem)).toContain(pending.code);
    expect((await periods.listed()).periods[6]?.status).toBe("open");

    const voided = await kit.call(
      "POST",
      `/treasury/movements/${pending.id}/void`,
      {
        cookie: world.treasurer,
        body: { version: pending.version, reason: "Compra cancelada" },
      },
    );
    expect(voided.status).toBe(200);
    const closed = await periods.close(7, { pendingDepositNote: NOTE });
    expect(closed.status).toBe(200);
  });

  test("closing needs periods:close", async () => {
    const res = await periods.close(
      7,
      { pendingDepositNote: NOTE },
      { cookie: periods.reopener },
    );
    expect(res.status).toBe(403);
  });
});

describe("POST /treasury/periods/:year/:month/reopen", () => {
  test("reopens with a reason, audited, keeps the history and the month can close again", async () => {
    await periods.closed(2);

    const res = await periods.reopen(2, {
      reason: "Falta un depósito del domingo",
    });
    expect(res.status).toBe(200);
    const reopened = (await res.json()) as PeriodDto;
    expect(reopened.status).toBe("open");
    expect(reopened.reopenings).toHaveLength(1);
    expect(reopened.reopenings[0]).toMatchObject({
      reason: "Falta un depósito del domingo",
    });

    const rows = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      action: "period.reopened",
      reason: "Falta un depósito del domingo",
    });

    expect((await periods.closed(2)).period.reopenings).toHaveLength(1);
    expect((await periods.listed()).periods[1]?.status).toBe("closed");
  });

  test("asks for a reason, for the permission and for a month that is closed", async () => {
    await periods.closed(8);
    expect((await periods.reopen(8, {})).status).toBe(400);
    expect(
      (await periods.reopen(8, undefined, { cookie: periods.closer })).status,
    ).toBe(403);
    expect((await periods.listed()).periods[7]?.status).toBe("closed");

    const open = await periods.reopen(9);
    expect(open.status).toBe(409);
    expect(await codeOf(open)).toBe("period_not_closed");
  });
});
