import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import type { FiscalYearCloseDto } from "@ancla/contracts";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import {
  createPeriodWorld,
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

const MINUTES = "Acta 14 de la asamblea ordinaria";

const closeYear = (
  body: Record<string, unknown> = {
    assemblyDate: "2026-03-29",
    minutesReference: MINUTES,
  },
  options: { year?: number; cookie?: string } = {},
) =>
  kit.call(
    "POST",
    `/treasury/fiscal-years/${options.year ?? PERIOD_YEAR}/close`,
    { cookie: options.cookie ?? periods.yearCloser, body },
  );

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

async function closeEveryMonth(except?: number): Promise<void> {
  for (let month = 1; month <= 12; month += 1) {
    if (month !== except) await periods.closed(month);
  }
}

describe("POST /treasury/fiscal-years/:year/close", () => {
  test("needs every month of the year closed and names the ones that are not", async () => {
    await periods.account({ openingBalance: "100" });
    await closeEveryMonth(11);
    const res = await closeYear();
    expect(res.status).toBe(409);
    const problem = (await res.json()) as { code: string; detail: string };
    expect(problem.code).toBe("months_not_closed");
    expect(problem.detail).toContain("11");
  });

  test("records the assembly date and the minutes, audited, and the year lists as closed", async () => {
    await periods.account({ openingBalance: "100" });
    await closeEveryMonth();

    const res = await closeYear();
    expect(res.status).toBe(201);
    const closed = (await res.json()) as FiscalYearCloseDto;
    expect(closed).toMatchObject({
      year: PERIOD_YEAR,
      assemblyDate: "2026-03-29",
      minutesReference: MINUTES,
    });
    expect(closed.recordedByName).not.toBeNull();

    const rows = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(rows.map((row) => row.action)).toEqual(["fiscalYear.closed"]);
    expect((await periods.listed()).fiscalYearClose).toMatchObject({
      year: PERIOD_YEAR,
      minutesReference: MINUTES,
    });
  });

  test("a closed year is final: it cannot be closed twice, its months do not reopen and nothing is written in it", async () => {
    const account = await periods.account({ openingBalance: "100" });
    await closeEveryMonth();
    expect((await closeYear()).status).toBe(201);

    const again = await closeYear();
    expect(again.status).toBe(409);
    expect(await codeOf(again)).toBe("fiscal_year_already_closed");

    const reopen = await periods.reopen(6);
    expect(reopen.status).toBe(409);
    expect(await codeOf(reopen)).toBe("fiscal_year_closed");
    expect((await periods.listed()).periods[5]?.status).toBe("closed");

    const write = await world.register(
      world.incomeBody(account.id, { operationDate: "2025-06-10" }),
    );
    expect(write.status).toBe(409);
    expect(await codeOf(write)).toBe("fiscal_year_closed");
  });

  test("the assembly date cannot be in the future, the minutes are required and the year must exist", async () => {
    await periods.account({ openingBalance: "100" });
    await closeEveryMonth();
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const future = await closeYear({
      assemblyDate: tomorrow,
      minutesReference: MINUTES,
    });
    expect(future.status).toBe(400);
    expect(await codeOf(future)).toBe("assembly_date_in_future");
    expect(
      (await closeYear({ assemblyDate: "2026-03-29", minutesReference: "" }))
        .status,
    ).toBe(400);
    const early = await closeYear(undefined, { year: 2023 });
    expect(early.status).toBe(400);
    expect(await codeOf(early)).toBe("before_start_date");
  });

  test("needs periods:closeYear: closing months is not enough", async () => {
    await periods.account({ openingBalance: "100" });
    await closeEveryMonth();
    const res = await closeYear(undefined, { cookie: periods.closer });
    expect(res.status).toBe(403);
    expect((await periods.listed()).fiscalYearClose).toBeNull();
  });
});
