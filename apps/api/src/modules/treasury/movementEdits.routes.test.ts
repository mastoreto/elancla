import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { MovementDetailDto } from "@ancla/contracts";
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

const REASON = "Corrección de un dato mal cargado";

const patch = (
  id: string,
  body: Record<string, unknown>,
  cookie = world.treasurer,
) => kit.call("PATCH", `/treasury/movements/${id}`, { cookie, body });

const voidIt = (
  id: string,
  body: Record<string, unknown>,
  cookie = world.treasurer,
) => kit.call("POST", `/treasury/movements/${id}/void`, { cookie, body });

/** A posted expense of 40 on an account holding 500. */
async function postedExpense(overrides: Record<string, unknown> = {}) {
  const account = await world.newAccount({ openingBalance: "500" });
  const expense = await world.registered(
    world.expenseBody(account.id, { budgetApproved: true, ...overrides }),
  );
  return { account, expense };
}

describe("PATCH /treasury/movements/:id", () => {
  test("an edit keeps the previous state as a revision with its reason, and audits both states", async () => {
    const { expense } = await postedExpense({ description: "Antes" });
    const res = await patch(expense.id, {
      version: expense.version,
      reason: REASON,
      concept: "Compra de pintura",
      description: "Después",
      counterpartyName: "Pinturería Norte",
      documentType: "invoice",
      documentNumber: "B-9",
      billedToOrganization: true,
      signedByName: "Lucía",
    });
    expect(res.status).toBe(200);
    const edited = (await res.json()) as MovementDetailDto;
    expect(edited).toMatchObject({
      concept: "Compra de pintura",
      description: "Después",
      counterpartyName: "Pinturería Norte",
      documentType: "invoice",
      documentNumber: "B-9",
      billedToOrganization: true,
      signedByName: "Lucía",
      version: expense.version + 1,
      amount: expense.amount,
    });
    expect(edited.revisions).toHaveLength(1);
    expect(edited.revisions[0]).toMatchObject({
      version: expense.version,
      reason: REASON,
      snapshot: {
        concept: expense.concept,
        description: "Antes",
        counterpartyName: "Ferretería Central",
        documentType: null,
        documentStatus: "pending",
      },
    });
    expect(edited.revisions[0]?.editedById).not.toBeNull();

    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit).toMatchObject({
      action: "movement.updated",
      entityId: expense.id,
      reason: REASON,
    });
    expect(audit?.before).toMatchObject({ concept: expense.concept });
    expect(audit?.after).toMatchObject({ concept: "Compra de pintura" });
  });

  test("handing in the missing document turns a pending expense into a presented one", async () => {
    const { expense } = await postedExpense();
    expect(expense.documentStatus).toBe("pending");
    const edited = (await (
      await patch(expense.id, {
        version: expense.version,
        reason: "Llegó la factura",
        documentType: "invoice",
        documentNumber: "A-55",
      })
    ).json()) as MovementDetailDto;
    expect(edited.documentStatus).toBe("presented");
  });

  test("the category and the fund can change, within their rules", async () => {
    const { expense } = await postedExpense();
    const moved = await patch(expense.id, {
      version: expense.version,
      reason: REASON,
      fundId: world.ministryFund.id,
    });
    expect(((await moved.json()) as MovementDetailDto).fundId).toBe(
      world.ministryFund.id,
    );
    const wrongCategory = await patch(expense.id, {
      version: expense.version + 1,
      reason: REASON,
      categoryId: world.incomeCategory.id,
    });
    expect(wrongCategory.status).toBe(400);
    expect(((await wrongCategory.json()) as { code: string }).code).toBe(
      "category_type_mismatch",
    );
  });

  test("an edit without a reason, with a blank one or with nothing to change is a 400", async () => {
    const { expense } = await postedExpense();
    for (const body of [
      { version: expense.version, concept: "Sin motivo" },
      { version: expense.version, reason: "  ", concept: "Motivo vacío" },
      { version: expense.version, reason: REASON },
    ]) {
      expect((await patch(expense.id, body)).status).toBe(400);
    }
    expect((await world.detail(expense.id)).revisions).toHaveLength(0);
  });

  test("amount, account, currency, date, kind and the approval flag cannot be edited", async () => {
    const { expense } = await postedExpense();
    const other = await world.newAccount();
    for (const change of [
      { amount: "1" },
      { accountId: other.id },
      { currency: "USD" },
      { operationDate: "2026-01-01" },
      { kind: "income" },
      { budgetApproved: false },
      { designationNote: "x" },
    ]) {
      const res = await patch(expense.id, {
        version: expense.version,
        reason: REASON,
        concept: "Nuevo",
        ...change,
      });
      expect(res.status).toBe(400);
    }
    const unchanged = await world.detail(expense.id);
    expect(unchanged).toMatchObject({
      amount: expense.amount,
      accountId: expense.accountId,
      concept: expense.concept,
      version: expense.version,
    });
  });

  test("an expense keeps its counterparty", async () => {
    const { expense } = await postedExpense();
    for (const counterpartyName of [null, ""]) {
      const res = await patch(expense.id, {
        version: expense.version,
        reason: REASON,
        counterpartyName,
      });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { code: string }).code).toBe(
        "counterparty_required",
      );
    }
  });

  test("two editors: the second one with the old version gets a 409", async () => {
    const { expense } = await postedExpense();
    const first = await patch(expense.id, {
      version: expense.version,
      reason: REASON,
      concept: "Primero",
    });
    expect(first.status).toBe(200);
    const second = await patch(expense.id, {
      version: expense.version,
      reason: REASON,
      concept: "Segundo",
    });
    expect(second.status).toBe(409);
    expect(((await second.json()) as { code: string }).code).toBe(
      "stale_version",
    );
    expect((await world.detail(expense.id)).concept).toBe("Primero");
  });

  test("a transfer leg only takes its concept and description", async () => {
    const from = await world.newAccount({ openingBalance: "100" });
    const to = await world.newAccount();
    const transfer = await world.registered({
      kind: "account_transfer",
      accountId: from.id,
      toAccountId: to.id,
      operationDate: "2026-03-10",
      amount: "20",
      concept: "Depósito",
    });
    const fund = await patch(transfer.id, {
      version: transfer.version,
      reason: REASON,
      fundId: world.ministryFund.id,
    });
    expect(fund.status).toBe(400);
    expect(((await fund.json()) as { code: string }).code).toBe(
      "field_not_editable",
    );
    const concept = await patch(transfer.id, {
      version: transfer.version,
      reason: REASON,
      concept: "Depósito en el BROU",
    });
    expect(concept.status).toBe(200);
  });

  test("a voided entry is not edited, and editing needs movements:edit", async () => {
    const { expense } = await postedExpense();
    const denied = await patch(
      expense.id,
      { version: expense.version, reason: REASON, concept: "x" },
      world.reader,
    );
    expect(denied.status).toBe(403);

    const voided = (await (
      await voidIt(expense.id, {
        version: expense.version,
        reason: "Duplicado",
      })
    ).json()) as MovementDetailDto;
    const res = await patch(expense.id, {
      version: voided.version,
      reason: REASON,
      concept: "Tarde",
    });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      "movement_not_editable",
    );
  });

  test("an unknown movement is a 404", async () => {
    const res = await patch("01900000-0000-7000-8000-000000000000", {
      version: 1,
      reason: REASON,
      concept: "x",
    });
    expect(res.status).toBe(404);
  });
});

describe("POST /treasury/movements/:id/void", () => {
  test("a counted entry gets a counter-entry and the balance goes back", async () => {
    const { account, expense } = await postedExpense();
    expect(await world.balanceOf(account.id)).toBe("460.0000");

    const res = await voidIt(expense.id, {
      version: expense.version,
      reason: "Se pagó dos veces",
    });
    expect(res.status).toBe(200);
    const voided = (await res.json()) as MovementDetailDto;
    expect(voided).toMatchObject({
      voided: true,
      status: "posted",
      voidReason: "Se pagó dos veces",
    });
    expect(voided.voidedAt).not.toBeNull();
    expect(voided.voidedByMovementId).not.toBeNull();

    const [counter] = voided.linked;
    expect(counter).toMatchObject({
      id: voided.voidedByMovementId,
      kind: "expense",
      direction: "in",
      amount: expense.amount,
      voidsMovementId: expense.id,
      accountId: account.id,
      status: "posted",
    });
    expect(counter?.code).not.toBe(expense.code);
    expect(await world.balanceOf(account.id)).toBe("500.0000");

    const audits = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audits.map((row) => row.action).sort()).toEqual([
      "movement.created",
      "movement.voided",
    ]);
    expect(audits.find((row) => row.action === "movement.voided")?.reason).toBe(
      "Se pagó dos veces",
    );
  });

  test("income and expense totals net out a voided entry", async () => {
    const account = await world.newAccount();
    const income = await world.registered(
      world.incomeBody(account.id, { amount: "80" }),
    );
    await world.registered(world.incomeBody(account.id, { amount: "20" }));
    await voidIt(income.id, {
      version: income.version,
      reason: "Error de carga",
    });
    const { totals } = await world.list(`accountId=${account.id}`);
    expect(totals).toEqual([
      { currency: "UYU", income: "20.0000", expense: "0.0000", net: "20.0000" },
    ]);
    const voidedOnly = await world.list(
      `accountId=${account.id}&status=voided`,
    );
    expect(voidedOnly.items.map((item) => item.id)).toEqual([income.id]);
  });

  test("voiding one leg of a transfer voids both and restores both balances", async () => {
    const from = await world.newAccount({ openingBalance: "300" });
    const to = await world.newAccount();
    const transfer = await world.registered({
      kind: "account_transfer",
      accountId: from.id,
      toAccountId: to.id,
      operationDate: "2026-03-10",
      amount: "120",
      concept: "Depósito",
    });
    expect(await world.balanceOf(to.id)).toBe("120.0000");

    const res = await voidIt(transfer.id, {
      version: transfer.version,
      reason: "Depósito equivocado",
    });
    expect(res.status).toBe(200);
    expect(await world.balanceOf(from.id)).toBe("300.0000");
    expect(await world.balanceOf(to.id)).toBe("0.0000");

    const legs = await world.list(`accountId=${to.id}`);
    expect(legs.items.filter((item) => item.voided)).toHaveLength(1);
    expect(legs.items).toHaveLength(2);
  });

  test("a future-dated entry is voided without ever counting", async () => {
    const account = await world.newAccount({ openingBalance: "10" });
    const future = await world.registered(
      world.incomeBody(account.id, {
        operationDate: "2099-06-01",
        amount: "500",
      }),
    );
    await voidIt(future.id, { version: future.version, reason: "Se canceló" });
    expect(await world.balanceOf(account.id)).toBe("10.0000");
    expect(await world.balanceOf(account.id, "2099-06-01")).toBe("10.0000");
    expect(await world.balanceOf(account.id, "2099-12-31")).toBe("10.0000");
  });

  test("a reason, the current version and the permission are required", async () => {
    const { expense } = await postedExpense();
    expect(
      (await voidIt(expense.id, { version: expense.version })).status,
    ).toBe(400);
    expect(
      (await voidIt(expense.id, { version: expense.version, reason: "" }))
        .status,
    ).toBe(400);
    const stale = await voidIt(expense.id, {
      version: 99,
      reason: "Motivo válido",
    });
    expect(stale.status).toBe(409);
    expect(((await stale.json()) as { code: string }).code).toBe(
      "stale_version",
    );
    const denied = await voidIt(
      expense.id,
      { version: expense.version, reason: "Motivo válido" },
      world.reader,
    );
    expect(denied.status).toBe(403);
    expect((await world.detail(expense.id)).voided).toBe(false);
  });

  test("an entry is voided once, and a counter-entry cannot be voided", async () => {
    const { expense } = await postedExpense();
    const first = (await (
      await voidIt(expense.id, {
        version: expense.version,
        reason: "Duplicado",
      })
    ).json()) as MovementDetailDto;
    const again = await voidIt(expense.id, {
      version: first.version,
      reason: "Otra vez",
    });
    expect(again.status).toBe(409);
    expect(((await again.json()) as { code: string }).code).toBe(
      "movement_not_voidable",
    );

    const counter = first.linked[0];
    const voidCounter = await voidIt(counter?.id ?? "", {
      version: counter?.version ?? 1,
      reason: "Deshacer",
    });
    expect(voidCounter.status).toBe(409);
  });

  test("two simultaneous voids create one counter-entry", async () => {
    const { account, expense } = await postedExpense();
    const answers = await Promise.all(
      [1, 2].map(() =>
        voidIt(expense.id, { version: expense.version, reason: "Carrera" }),
      ),
    );
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
    expect(await world.balanceOf(account.id)).toBe("500.0000");
    expect((await world.list(`accountId=${account.id}`)).items).toHaveLength(3);
  });
});
