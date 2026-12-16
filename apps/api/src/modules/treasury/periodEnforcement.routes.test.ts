import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import type { MovementDetailDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import {
  createPeriodWorld,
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

const MARCH = "2025-03-10";
const APRIL = "2025-04-10";

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

/** A cash account that holds 500, a posted expense and a pending one, all dated in March. */
async function marchBooks() {
  const account = await periods.account({ openingBalance: "500" });
  const posted = await world.registered(
    world.expenseBody(account.id, {
      operationDate: MARCH,
      budgetApproved: true,
    }),
  );
  const pending = await world.registered(
    world.expenseBody(account.id, { operationDate: MARCH }),
  );
  expect(pending.status).toBe("pending_approval");
  return { account, posted, pending };
}

/**
 * Closing March while its pending expense is still dated in it is refused (see the period tests),
 * so the expense is moved out for the close and back after it: the state the votes and voids of a
 * closed month must still be refused in, whatever way the books got there.
 */
async function closeMarch(pendingId: string): Promise<void> {
  const setDate = (day: string) =>
    db.movement.update({
      where: { id: pendingId },
      data: { operationDate: new Date(`${day}T00:00:00.000Z`) },
    });
  await setDate(APRIL);
  await periods.closed(3);
  await setDate(MARCH);
}

describe("a closed month blocks the entries dated in it", () => {
  test("registering an income, an expense or a transfer dated in it is a 409 and nothing is written", async () => {
    const { account, pending } = await marchBooks();
    const other = await periods.account({ openingBalance: "0" });
    await closeMarch(pending.id);

    for (const body of [
      world.incomeBody(account.id, { operationDate: MARCH }),
      world.expenseBody(account.id, {
        operationDate: MARCH,
        budgetApproved: true,
      }),
      {
        kind: "account_transfer",
        accountId: account.id,
        toAccountId: other.id,
        operationDate: MARCH,
        amount: "10",
        concept: "Depósito",
      },
    ]) {
      const res = await world.register(body);
      expect(res.status).toBe(409);
      expect(await codeOf(res)).toBe("period_closed");
    }
    const listed = await world.list(
      `accountId=${account.id}&from=${MARCH}&to=${MARCH}`,
    );
    expect(listed.items).toHaveLength(2);
  });

  test("another month of the same year still takes entries", async () => {
    const { account, pending } = await marchBooks();
    await closeMarch(pending.id);
    const res = await world.register(
      world.incomeBody(account.id, { operationDate: APRIL }),
    );
    expect(res.status).toBe(201);
  });

  test("editing, attaching to, voiding or voting on an entry dated in it is a 409", async () => {
    const { posted, pending } = await marchBooks();
    await closeMarch(pending.id);

    const edit = await kit.call("PATCH", `/treasury/movements/${posted.id}`, {
      cookie: world.treasurer,
      body: { version: posted.version, reason: "Corrección", concept: "Otro" },
    });
    expect(edit.status).toBe(409);
    expect(await codeOf(edit)).toBe("period_closed");

    for (const [id, version] of [
      [posted.id, posted.version],
      [pending.id, pending.version],
    ] as const) {
      const voided = await kit.call("POST", `/treasury/movements/${id}/void`, {
        cookie: world.treasurer,
        body: { version, reason: "Error de carga" },
      });
      expect(voided.status).toBe(409);
      expect(await codeOf(voided)).toBe("period_closed");
    }

    const vote = await world.vote(pending.id, world.board[0] ?? "");
    expect(vote.status).toBe(409);
    expect(await codeOf(vote)).toBe("period_closed");

    const attach = await kit.call(
      "POST",
      `/treasury/movements/${posted.id}/attachments`,
      {
        cookie: world.treasurer,
        body: { mediaFileId: crypto.randomUUID() },
      },
    );
    expect(attach.status).toBe(409);

    const detail = await world.detail(pending.id);
    expect(detail.status).toBe("pending_approval");
    expect(detail.approvals).toHaveLength(0);
  });

  test("correcting the opening balance is blocked while the month of the start date is closed", async () => {
    const account = await periods.account({ openingBalance: "100" });
    await periods.closed(1, 2024);
    const res = await kit.call("PATCH", `/treasury/accounts/${account.id}`, {
      cookie: world.admin,
      body: {
        version: account.version,
        name: account.name,
        openingBalance: "250",
      },
    });
    expect(res.status).toBe(409);
    expect(await codeOf(res)).toBe("period_closed");
  });

  test("reopening the month lets the same changes through", async () => {
    const { posted, pending } = await marchBooks();
    await closeMarch(pending.id);
    expect((await periods.reopen(3)).status).toBe(200);

    const edit = await kit.call("PATCH", `/treasury/movements/${posted.id}`, {
      cookie: world.treasurer,
      body: { version: posted.version, reason: "Corrección", concept: "Otro" },
    });
    expect(edit.status).toBe(200);
    expect((await world.vote(pending.id, world.board[0] ?? "")).status).toBe(
      201,
    );
    const voided = await kit.call(
      "POST",
      `/treasury/movements/${posted.id}/void`,
      {
        cookie: world.treasurer,
        body: {
          version: ((await edit.json()) as MovementDetailDto).version,
          reason: "Error de carga",
        },
      },
    );
    expect(voided.status).toBe(200);
  });

  test("a transfer with one leg in a closed month cannot be voided from the other leg", async () => {
    const from = await periods.account({ openingBalance: "300" });
    const to = await periods.account({ openingBalance: "0" });
    const transfer = await world.registered({
      kind: "account_transfer",
      accountId: from.id,
      toAccountId: to.id,
      operationDate: MARCH,
      amount: "50",
      concept: "Depósito",
    });
    await periods.closed(3);
    const res = await kit.call(
      "POST",
      `/treasury/movements/${transfer.id}/void`,
      {
        cookie: world.treasurer,
        body: { version: transfer.version, reason: "Error de carga" },
      },
    );
    expect(res.status).toBe(409);
    expect(await codeOf(res)).toBe("period_closed");
  });

  test("a write that races the close of its month either lands before it or is refused", async () => {
    const account = await periods.account({ openingBalance: "100" });
    const [write, close] = await Promise.all([
      world.register(world.incomeBody(account.id, { operationDate: MARCH })),
      periods.close(3, { pendingDepositNote: "Pendiente" }),
    ]);
    expect(close.status).toBe(200);
    expect([201, 409]).toContain(write.status);
    const count = await world.list(
      `accountId=${account.id}&from=${MARCH}&to=${MARCH}`,
    );
    expect(count.items).toHaveLength(write.status === 201 ? 1 : 0);
  });
});
