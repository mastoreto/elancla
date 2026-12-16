import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { MovementDetailDto, TreasurySettingsDto } from "@ancla/contracts";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();
let world: MovementWorld;

beforeAll(async () => {
  world = await createMovementWorld(kit);
});

afterAll(() => kit.cleanup());

/** A pending expense of 40 on a fresh account that holds 500. */
async function pendingExpense() {
  const account = await world.newAccount({ openingBalance: "500" });
  const expense = await world.registered(world.expenseBody(account.id));
  expect(expense.status).toBe("pending_approval");
  return { account, expense };
}

async function setQuorum(approvalQuorum: number): Promise<void> {
  const current = (await (
    await kit.call("GET", "/treasury/settings", { cookie: world.admin })
  ).json()) as TreasurySettingsDto;
  const res = await kit.call("PATCH", "/treasury/settings", {
    cookie: world.admin,
    body: { ...current, approvalQuorum },
  });
  expect(res.status).toBe(200);
}

describe("POST /treasury/movements/:id/approvals", () => {
  test("the default quorum of three approvals posts the expense and it starts counting", async () => {
    const { account, expense } = await pendingExpense();
    for (const [index, member] of world.board.slice(0, 2).entries()) {
      const res = await world.vote(expense.id, member, "approve");
      expect(res.status).toBe(201);
      const body = (await res.json()) as MovementDetailDto;
      expect(body.status).toBe("pending_approval");
      expect(body.approvals).toHaveLength(index + 1);
      expect(await world.balanceOf(account.id)).toBe("500.0000");
    }

    const last = await world.vote(
      expense.id,
      world.board[2] ?? "",
      "approve",
      "De acuerdo",
    );
    expect(last.status).toBe(201);
    const posted = (await last.json()) as MovementDetailDto;
    expect(posted).toMatchObject({
      status: "posted",
      approvalQuorum: 3,
      version: expense.version + 1,
    });
    expect(posted.approvals.map((vote) => vote.decision)).toEqual([
      "approve",
      "approve",
      "approve",
    ]);
    expect(posted.approvals.at(-1)?.comment).toBe("De acuerdo");
    expect(await world.balanceOf(account.id)).toBe("460.0000");

    const actions = (await auditRowsOf({ entityId: expense.id })).map(
      (row) => row.action,
    );
    expect(
      actions.filter((action) => action === "movement.vote.cast"),
    ).toHaveLength(3);
    expect(actions).toContain("movement.approved");
  });

  test("a rejecting quorum rejects it: it never counts and cannot be edited or voided", async () => {
    const { account, expense } = await pendingExpense();
    for (const member of world.board.slice(0, 3)) {
      await world.vote(expense.id, member, "reject");
    }
    const rejected = await world.detail(expense.id);
    expect(rejected.status).toBe("rejected");
    expect(await world.balanceOf(account.id)).toBe("500.0000");

    const edit = await kit.call("PATCH", `/treasury/movements/${expense.id}`, {
      cookie: world.treasurer,
      body: { version: rejected.version, reason: "Intento", concept: "Otro" },
    });
    expect(edit.status).toBe(409);
    const voided = await kit.call(
      "POST",
      `/treasury/movements/${expense.id}/void`,
      {
        cookie: world.treasurer,
        body: { version: rejected.version, reason: "Intento" },
      },
    );
    expect(voided.status).toBe(409);
    expect(
      (await auditRowsOf({ entityId: expense.id })).map((row) => row.action),
    ).toContain("movement.rejected");
  });

  test("mixed votes settle on the first side that reaches the quorum", async () => {
    const { expense } = await pendingExpense();
    await world.vote(expense.id, world.board[0] ?? "", "reject");
    await world.vote(expense.id, world.board[1] ?? "", "approve");
    await world.vote(expense.id, world.board[2] ?? "", "reject");
    expect((await world.detail(expense.id)).status).toBe("pending_approval");
    await world.vote(expense.id, world.board[3] ?? "", "approve");
    // Two against two: neither side has three.
    expect((await world.detail(expense.id)).status).toBe("pending_approval");
  });

  test("who registered the expense cannot vote on it", async () => {
    const account = await world.newAccount({ openingBalance: "100" });
    const expense = await world.registered(
      world.expenseBody(account.id),
      world.creatorVoter,
    );
    const res = await world.vote(expense.id, world.creatorVoter);
    expect(res.status).toBe(403);
    expect(((await res.json()) as { code: string }).code).toBe(
      "creator_cannot_vote",
    );
    expect((await world.detail(expense.id)).approvals).toHaveLength(0);
  });

  test("each member votes once", async () => {
    const { expense } = await pendingExpense();
    expect((await world.vote(expense.id, world.board[0] ?? "")).status).toBe(
      201,
    );
    const again = await world.vote(expense.id, world.board[0] ?? "", "reject");
    expect(again.status).toBe(409);
    expect(((await again.json()) as { code: string }).code).toBe(
      "already_voted",
    );
    expect((await world.detail(expense.id)).approvals).toHaveLength(1);
  });

  test("simultaneous votes are all counted and the expense is posted once", async () => {
    const { account, expense } = await pendingExpense();
    const answers = await Promise.all(
      world.board.slice(0, 3).map((member) => world.vote(expense.id, member)),
    );
    expect(answers.map((answer) => answer.status)).toEqual([201, 201, 201]);
    const settled = await world.detail(expense.id);
    expect(settled.status).toBe("posted");
    expect(settled.approvals).toHaveLength(3);
    expect(await world.balanceOf(account.id)).toBe("460.0000");
    const approvedRows = await auditRowsOf({
      entityId: expense.id,
      action: "movement.approved",
    });
    expect(approvedRows).toHaveLength(1);
  });

  test("changing the quorum in the settings changes the rule", async () => {
    await setQuorum(2);
    try {
      const { account, expense } = await pendingExpense();
      await world.vote(expense.id, world.board[0] ?? "");
      const res = await world.vote(expense.id, world.board[1] ?? "");
      expect(((await res.json()) as MovementDetailDto).status).toBe("posted");
      expect(await world.balanceOf(account.id)).toBe("460.0000");
    } finally {
      await setQuorum(3);
    }
  });

  test("only a pending expense takes votes", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    const approved = await world.registered(
      world.expenseBody(account.id, { budgetApproved: true }),
    );
    for (const id of [income.id, approved.id]) {
      const res = await world.vote(id, world.board[0] ?? "");
      expect(res.status).toBe(409);
      expect(((await res.json()) as { code: string }).code).toBe(
        "movement_not_pending",
      );
    }
    const unknown = await world.vote(
      "01900000-0000-7000-8000-000000000000",
      world.board[0] ?? "",
    );
    expect(unknown.status).toBe(404);
  });

  test("a user without movements:approve gets a 403 and the vote is not recorded", async () => {
    const { expense } = await pendingExpense();
    const res = await world.vote(expense.id, world.treasurer);
    expect(res.status).toBe(403);
    expect((await world.detail(expense.id)).approvals).toHaveLength(0);
    const rows = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(rows.map((row) => row.action)).toContain("permission.denied");
  });

  test("a pending expense that is voided leaves the queue and takes no votes", async () => {
    const { account, expense } = await pendingExpense();
    const res = await kit.call(
      "POST",
      `/treasury/movements/${expense.id}/void`,
      {
        cookie: world.treasurer,
        body: { version: expense.version, reason: "Se registró por error" },
      },
    );
    expect(res.status).toBe(200);
    const voided = (await res.json()) as MovementDetailDto;
    expect(voided).toMatchObject({
      status: "voided",
      voided: true,
      voidReason: "Se registró por error",
      voidedByMovementId: null,
    });
    expect(await world.balanceOf(account.id)).toBe("500.0000");
    expect((await world.vote(expense.id, world.board[0] ?? "")).status).toBe(
      409,
    );
    // No counter-entry: the account still only has its opening balance and the voided expense.
    expect((await world.list(`accountId=${account.id}`)).items).toHaveLength(2);
  });
});
