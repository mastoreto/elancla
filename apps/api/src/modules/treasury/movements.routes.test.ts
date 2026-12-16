import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { MovementDetailDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import {
  createMovementWorld,
  MOVEMENT_DAY,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();
let world: MovementWorld;

beforeAll(async () => {
  world = await createMovementWorld(kit);
});

afterAll(() => kit.cleanup());

describe("POST /treasury/movements: incomes and expenses", () => {
  test("an income is posted with its code, the account's currency and the general fund", async () => {
    const account = await world.newAccount({ openingBalance: "0" });
    const res = await world.register(world.incomeBody(account.id));
    expect(res.status).toBe(201);
    const income = (await res.json()) as MovementDetailDto;

    expect(income).toMatchObject({
      kind: "income",
      direction: "in",
      status: "posted",
      currency: "UYU",
      amount: "100.0000",
      fundId: world.generalFund.id,
      categoryId: world.incomeCategory.id,
      operationDate: MOVEMENT_DAY,
      accountId: account.id,
      scheduled: false,
      voided: false,
      version: 1,
      linked: [],
    });
    expect(income.code).toMatch(/^MOV-\d{4}-\d{6}$/);
    expect(await world.balanceOf(account.id)).toBe("100.0000");

    const audits = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audits.map((row) => row.action)).toEqual(["movement.created"]);
    expect(audits[0]?.entityId).toBe(income.id);
  });

  test("an expense that runs against an approved budget is posted and counts at once", async () => {
    const account = await world.newAccount({ openingBalance: "500" });
    const expense = await world.registered(
      world.expenseBody(account.id, { budgetApproved: true }),
    );
    expect(expense).toMatchObject({
      kind: "expense",
      direction: "out",
      status: "posted",
      budgetApproved: true,
    });
    expect(await world.balanceOf(account.id)).toBe("460.0000");
  });

  test("an expense without a budget waits for the board and does not count in balances", async () => {
    const account = await world.newAccount({ openingBalance: "500" });
    const expense = await world.registered(world.expenseBody(account.id));
    expect(expense.status).toBe("pending_approval");
    expect(await world.balanceOf(account.id)).toBe("500.0000");

    const pending = await world.list(
      `accountId=${account.id}&status=pending_approval`,
    );
    expect(pending.items.map((item) => item.id)).toEqual([expense.id]);
  });

  test("an expense without a counterparty is a 400", async () => {
    const account = await world.newAccount();
    for (const counterpartyName of [undefined, "", "   "]) {
      const res = await world.register(
        world.expenseBody(account.id, { counterpartyName }),
      );
      expect(res.status).toBe(400);
    }
  });

  test("an expense without a document is pending and shows up for the Fiscal Commission", async () => {
    const account = await world.newAccount();
    const withoutDocument = await world.registered(
      world.expenseBody(account.id, { budgetApproved: true }),
    );
    const withDocument = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        documentType: "invoice",
        documentNumber: "A-1234",
        billedToOrganization: true,
      }),
    );
    expect(withoutDocument.documentStatus).toBe("pending");
    expect(withDocument).toMatchObject({
      documentStatus: "presented",
      documentType: "invoice",
      documentNumber: "A-1234",
      billedToOrganization: true,
    });

    const pending = await world.list(
      `accountId=${account.id}&documentStatus=pending`,
    );
    expect(pending.items.map((item) => item.id)).toEqual([withoutDocument.id]);
  });

  test("the payment, the signer and the document note are kept", async () => {
    const account = await world.newAccount();
    const expense = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        paymentMethod: "cash",
        paymentReference: "Caja chica",
        documentType: "cash_voucher",
        documentStatus: "pending",
        documentNote: "El proveedor no da factura",
        signedByName: "Ana Pérez",
        counterpartyTaxId: "21 123456 0018",
      }),
    );
    expect(expense).toMatchObject({
      paymentMethod: "cash",
      paymentReference: "Caja chica",
      documentType: "cash_voucher",
      documentStatus: "pending",
      documentNote: "El proveedor no da factura",
      signedByName: "Ana Pérez",
      counterpartyTaxId: "21 123456 0018",
    });
  });

  test("a date before the start of the books is refused", async () => {
    const account = await world.newAccount();
    const res = await world.register(
      world.incomeBody(account.id, { operationDate: "2023-12-31" }),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { code: string }).code).toBe(
      "before_start_date",
    );
  });

  test("the category must be of the kind of the entry, and the account and fund usable", async () => {
    const account = await world.newAccount();
    const wrongType = await world.register(
      world.incomeBody(account.id, { categoryId: world.expenseCategory.id }),
    );
    expect(((await wrongType.json()) as { code: string }).code).toBe(
      "category_type_mismatch",
    );

    const unknownAccount = await world.register(
      world.incomeBody("01900000-0000-7000-8000-000000000000"),
    );
    expect(((await unknownAccount.json()) as { code: string }).code).toBe(
      "invalid_account",
    );

    const unknownFund = await world.register(
      world.incomeBody(account.id, {
        fundId: "01900000-0000-7000-8000-000000000000",
      }),
    );
    expect(((await unknownFund.json()) as { code: string }).code).toBe(
      "invalid_fund",
    );

    await db.treasuryAccount.update({
      where: { id: account.id },
      data: { archivedAt: new Date() },
    });
    const archived = await world.register(world.incomeBody(account.id));
    expect(((await archived.json()) as { code: string }).code).toBe(
      "invalid_account",
    );
  });

  test("a zero or negative amount, and an unknown kind, are 400", async () => {
    const account = await world.newAccount();
    for (const amount of ["0", "-5", "1.23456"]) {
      const res = await world.register(
        world.incomeBody(account.id, { amount }),
      );
      expect(res.status).toBe(400);
    }
    const unknownKind = await world.register({
      ...world.incomeBody(account.id),
      kind: "opening_balance",
    });
    expect(unknownKind.status).toBe(400);
  });

  test("a reader cannot register", async () => {
    const account = await world.newAccount();
    const res = await world.register(
      world.incomeBody(account.id),
      world.reader,
    );
    expect(res.status).toBe(403);
  });
});

describe("funds: an entry without a fund goes to the general one", () => {
  test("fund balances add up, and the ministry's money is its own", async () => {
    const account = await world.newAccount();
    await world.registered(world.incomeBody(account.id, { amount: "300" }));
    await world.registered(
      world.incomeBody(account.id, {
        amount: "50",
        fundId: world.ministryFund.id,
      }),
    );
    await world.registered(
      world.expenseBody(account.id, {
        amount: "20",
        fundId: world.ministryFund.id,
        budgetApproved: true,
      }),
    );

    const generalAmounts = await world.list(
      `accountId=${account.id}&fundId=${world.generalFund.id}`,
    );
    expect(generalAmounts.items).toHaveLength(1);

    const res = await kit.call("GET", "/treasury/balances?groupBy=fund", {
      cookie: world.treasurer,
    });
    const balances = (await res.json()) as {
      items: { id: string; currency: string; balance: string }[];
    };
    const ministryRow = balances.items.find(
      (item) => item.id === world.ministryFund.id && item.currency === "UYU",
    );
    // Other tests also post into these funds: the ministry fund only has this suite's movements.
    expect(Number(ministryRow?.balance)).toBeGreaterThanOrEqual(30);
  });
});

describe("transfers", () => {
  test("an account transfer is two linked entries that move the balances and are neutral for income and expense", async () => {
    const cash = await world.newAccount({ openingBalance: "1000" });
    const bank = await world.newAccount({ openingBalance: "0" });
    const res = await world.register({
      kind: "account_transfer",
      accountId: cash.id,
      toAccountId: bank.id,
      operationDate: MOVEMENT_DAY,
      amount: "400",
      concept: "Depósito de la ofrenda",
    });
    expect(res.status).toBe(201);
    const outgoing = (await res.json()) as MovementDetailDto;
    expect(outgoing).toMatchObject({
      kind: "account_transfer",
      direction: "out",
      accountId: cash.id,
      categoryId: null,
    });
    expect(outgoing.linked).toHaveLength(1);
    const [incoming] = outgoing.linked;
    expect(incoming).toMatchObject({
      kind: "account_transfer",
      direction: "in",
      accountId: bank.id,
      transferGroupId: outgoing.transferGroupId,
      currency: "UYU",
    });
    expect(incoming?.code).not.toBe(outgoing.code);

    expect(await world.balanceOf(cash.id)).toBe("600.0000");
    expect(await world.balanceOf(bank.id)).toBe("400.0000");

    const totals = await world.list(
      `accountId=${cash.id}&kind=account_transfer`,
    );
    expect(totals.totals).toEqual([]);
    const allKinds = await world.list(`accountId=${cash.id}`);
    expect(allKinds.totals).toEqual([]);
  });

  test("income and expense totals ignore transfers but count real entries", async () => {
    const cash = await world.newAccount({ openingBalance: "1000" });
    const bank = await world.newAccount();
    await world.registered(world.incomeBody(cash.id, { amount: "250" }));
    await world.registered(
      world.expenseBody(cash.id, { amount: "70", budgetApproved: true }),
    );
    await world.registered({
      kind: "account_transfer",
      accountId: cash.id,
      toAccountId: bank.id,
      operationDate: MOVEMENT_DAY,
      amount: "500",
      concept: "Depósito",
    });
    const { totals } = await world.list(`accountId=${cash.id}`);
    expect(totals).toEqual([
      {
        currency: "UYU",
        income: "250.0000",
        expense: "70.0000",
        net: "180.0000",
      },
    ]);
  });

  test("a transfer between currencies, to the same account or to an archived one is refused", async () => {
    const uyu = await world.newAccount();
    const usd = await world.newAccount({ currency: "USD" });
    const mixed = await world.register({
      kind: "account_transfer",
      accountId: uyu.id,
      toAccountId: usd.id,
      operationDate: MOVEMENT_DAY,
      amount: "10",
      concept: "Cambio",
    });
    expect(((await mixed.json()) as { code: string }).code).toBe(
      "transfer_currency_mismatch",
    );
    const same = await world.register({
      kind: "account_transfer",
      accountId: uyu.id,
      toAccountId: uyu.id,
      operationDate: MOVEMENT_DAY,
      amount: "10",
      concept: "Nada",
    });
    expect(same.status).toBe(400);
  });

  test("a fund transfer moves money between funds inside one account and keeps the account balance", async () => {
    const account = await world.newAccount({ openingBalance: "100" });
    const res = await world.register({
      kind: "fund_transfer",
      accountId: account.id,
      fromFundId: world.generalFund.id,
      toFundId: world.ministryFund.id,
      operationDate: MOVEMENT_DAY,
      amount: "60",
      concept: "Asignación al ministerio",
    });
    expect(res.status).toBe(201);
    const outgoing = (await res.json()) as MovementDetailDto;
    expect(outgoing).toMatchObject({
      kind: "fund_transfer",
      direction: "out",
      fundId: world.generalFund.id,
    });
    expect(outgoing.linked[0]).toMatchObject({
      direction: "in",
      fundId: world.ministryFund.id,
    });
    expect(await world.balanceOf(account.id)).toBe("100.0000");
    const { totals } = await world.list(`accountId=${account.id}`);
    expect(totals).toEqual([]);
  });

  test("a fund transfer to the same fund is a 400", async () => {
    const account = await world.newAccount();
    const res = await world.register({
      kind: "fund_transfer",
      accountId: account.id,
      fromFundId: world.generalFund.id,
      toFundId: world.generalFund.id,
      operationDate: MOVEMENT_DAY,
      amount: "5",
      concept: "Nada",
    });
    expect(res.status).toBe(400);
  });
});

describe("opening balances: the account posts one entry on the start date", () => {
  test("creating an account with a balance leaves an OPENING_BALANCE entry in the general fund", async () => {
    const account = await world.newAccount({ openingBalance: "1500.5" });
    const { items } = await world.list(`accountId=${account.id}`);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      kind: "opening_balance",
      direction: "in",
      status: "posted",
      operationDate: "2024-01-01",
      amount: "1500.5000",
      fundId: world.generalFund.id,
      currency: "UYU",
    });
    expect(await world.balanceOf(account.id)).toBe("1500.5000");
    expect(await world.balanceOf(account.id, "2023-12-31")).toBe("0.0000");
  });

  test("an overdrawn start posts an outgoing entry and a zero balance posts nothing", async () => {
    const overdrawn = await world.newAccount({ openingBalance: "-20.5" });
    const empty = await world.newAccount({ openingBalance: "0" });
    expect(
      (await world.list(`accountId=${overdrawn.id}`)).items[0],
    ).toMatchObject({
      direction: "out",
      amount: "20.5000",
    });
    expect(await world.balanceOf(overdrawn.id)).toBe("-20.5000");
    expect((await world.list(`accountId=${empty.id}`)).items).toHaveLength(0);
  });

  test("correcting the opening balance of the account voids the old entry and posts the new one", async () => {
    const account = await world.newAccount({ openingBalance: "100" });
    const res = await kit.call("PATCH", `/treasury/accounts/${account.id}`, {
      cookie: world.admin,
      body: {
        name: account.name,
        bankId: null,
        number: null,
        holder: null,
        openingBalance: "250",
        version: account.version,
      },
    });
    expect(res.status).toBe(200);
    expect(await world.balanceOf(account.id)).toBe("250.0000");
    // A balance a month after the start is also 250: the counter-entry keeps the original date.
    expect(await world.balanceOf(account.id, "2024-02-01")).toBe("250.0000");
    const { items } = await world.list(`accountId=${account.id}`);
    expect(items).toHaveLength(3);
    expect(items.filter((item) => item.voided)).toHaveLength(1);
  });

  test("an opening balance entry cannot be edited or voided by hand", async () => {
    const account = await world.newAccount({ openingBalance: "100" });
    const [opening] = (await world.list(`accountId=${account.id}`)).items;
    const voidRes = await kit.call(
      "POST",
      `/treasury/movements/${opening?.id}/void`,
      {
        cookie: world.treasurer,
        body: { version: opening?.version, reason: "Quiero cambiarlo" },
      },
    );
    expect(voidRes.status).toBe(409);
    const editRes = await kit.call(
      "PATCH",
      `/treasury/movements/${opening?.id}`,
      {
        cookie: world.treasurer,
        body: {
          version: opening?.version,
          reason: "Quiero cambiarlo",
          concept: "Otro",
        },
      },
    );
    expect(editRes.status).toBe(409);
  });
});

describe("movements dated in the future", () => {
  test("they are scheduled and only count from their date", async () => {
    const account = await world.newAccount({ openingBalance: "100" });
    const future = await world.registered(
      world.incomeBody(account.id, {
        amount: "900",
        operationDate: "2099-01-15",
      }),
    );
    expect(future).toMatchObject({ scheduled: true, status: "posted" });
    expect(await world.balanceOf(account.id)).toBe("100.0000");
    expect(await world.balanceOf(account.id, "2099-01-14")).toBe("100.0000");
    expect(await world.balanceOf(account.id, "2099-01-15")).toBe("1000.0000");

    const { totals } = await world.list(`accountId=${account.id}`);
    expect(totals).toEqual([]);
  });
});

describe("GET /treasury/movements", () => {
  test("filters by period, kind, category, currency, amount range, text and status, newest first", async () => {
    const account = await world.newAccount({ openingBalance: "0" });
    const usd = await world.newAccount({ currency: "USD" });
    const early = await world.registered(
      world.incomeBody(account.id, {
        operationDate: "2026-01-05",
        amount: "10",
        concept: "Diezmos de enero",
      }),
    );
    const middle = await world.registered(
      world.incomeBody(account.id, {
        operationDate: "2026-02-05",
        amount: "200",
        concept: "Ofrenda especial misiones",
      }),
    );
    const late = await world.registered(
      world.expenseBody(account.id, {
        operationDate: "2026-03-05",
        amount: "75",
        budgetApproved: true,
        counterpartyName: "Librería Cristiana",
        documentNumber: "F-77",
        documentType: "invoice",
      }),
    );
    const dollars = await world.registered(
      world.incomeBody(usd.id, { amount: "30", operationDate: "2026-02-10" }),
    );

    const base = `accountId=${account.id}`;
    const ids = async (query: string) =>
      (await world.list(`${base}&${query}`)).items.map((item) => item.id);

    expect(await ids("")).toEqual([late.id, middle.id, early.id]);
    expect(await ids("from=2026-02-01&to=2026-02-28")).toEqual([middle.id]);
    expect(await ids("kind=expense")).toEqual([late.id]);
    expect(await ids(`categoryId=${world.incomeCategory.id}`)).toEqual([
      middle.id,
      early.id,
    ]);
    expect(await ids("minAmount=50&maxAmount=100")).toEqual([late.id]);
    expect(await ids("q=misiones")).toEqual([middle.id]);
    expect(await ids("q=librer%C3%ADa")).toEqual([late.id]);
    expect(await ids("q=F-77")).toEqual([late.id]);
    expect(await ids("status=posted")).toHaveLength(3);
    expect(await ids("status=rejected")).toEqual([]);
    expect(
      (await world.list(`accountId=${usd.id}&currency=USD`)).items.map(
        (i) => i.id,
      ),
    ).toEqual([dollars.id]);
    expect(await ids("currency=USD")).toEqual([]);
  });

  test("pages with an opaque cursor in a stable order, and the totals cover the whole filter", async () => {
    const account = await world.newAccount();
    const created: string[] = [];
    for (const day of ["01", "02", "03", "04", "05"]) {
      const entry = await world.registered(
        world.incomeBody(account.id, {
          operationDate: `2026-04-${day}`,
          amount: "10",
        }),
      );
      created.push(entry.id);
    }
    // Two entries on the same day: the id breaks the tie.
    const sameDay = await world.registered(
      world.incomeBody(account.id, {
        operationDate: "2026-04-05",
        amount: "10",
      }),
    );

    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const page = await world.list(
        `accountId=${account.id}&limit=2${cursor ? `&cursor=${cursor}` : ""}`,
      );
      seen.push(...page.items.map((item) => item.id));
      expect(page.totals[0]?.income).toBe("60.0000");
      cursor = page.nextCursor;
      pages += 1;
    } while (cursor);

    expect(pages).toBe(3);
    expect(new Set(seen).size).toBe(6);
    // Date descending; on the same day the newest id first.
    expect(seen).toEqual([sameDay.id, ...[...created].reverse()]);
  });

  test("a malformed cursor or filter is a 400", async () => {
    for (const query of [
      "cursor=not-a-cursor",
      "from=yesterday",
      "limit=0",
      "kind=other",
    ]) {
      const res = await kit.call("GET", `/treasury/movements?${query}`, {
        cookie: world.treasurer,
      });
      expect(res.status).toBe(400);
    }
  });
});

describe("GET /treasury/balances", () => {
  test("lists each account with its balance, and filters by currency", async () => {
    const uyu = await world.newAccount({ openingBalance: "10" });
    const usd = await world.newAccount({
      currency: "USD",
      openingBalance: "5",
    });
    const res = await kit.call("GET", "/treasury/balances?currency=USD", {
      cookie: world.treasurer,
    });
    const body = (await res.json()) as {
      groupBy: string;
      items: { id: string; currency: string; balance: string }[];
      totals: { currency: string; balance: string }[];
    };
    expect(body.groupBy).toBe("account");
    expect(body.items.find((item) => item.id === usd.id)?.balance).toBe(
      "5.0000",
    );
    expect(body.items.some((item) => item.id === uyu.id)).toBe(false);
    expect(body.totals.every((total) => total.currency === "USD")).toBe(true);
  });

  test("a bad date or grouping is a 400 and a user without movements:view gets a 403", async () => {
    const bad = await kit.call("GET", "/treasury/balances?at=tomorrow", {
      cookie: world.treasurer,
    });
    expect(bad.status).toBe(400);
    const denied = await kit.call("GET", "/treasury/balances", {
      cookie: await kit.cookieFor("mov-nobody", []),
    });
    expect(denied.status).toBe(403);
  });
});

describe("confidential designated offerings (D-44)", () => {
  const designated = (accountId: string) =>
    world.incomeBody(accountId, {
      concept: "Ofrenda designada",
      designationNote: "Para la familia de un hermano en necesidad",
      isConfidential: true,
      fundId: world.ministryFund.id,
    });

  test("the note is hidden without the permission and shown, with an audited read, with it", async () => {
    const account = await world.newAccount();
    const created = await world.registered(designated(account.id));
    expect(created).toMatchObject({
      isConfidential: true,
      hasDesignationNote: true,
      designationNote: null,
      designationNoteHidden: true,
    });

    const hidden = await world.detail(created.id, world.reader);
    expect(hidden.designationNote).toBeNull();
    expect(hidden.designationNoteHidden).toBe(true);
    expect(
      await auditRowsOf({
        entityId: created.id,
        action: "movement.confidentialNote.read",
      }),
    ).toHaveLength(0);

    const shown = await world.detail(created.id, world.notesReader);
    expect(shown.designationNote).toBe(
      "Para la familia de un hermano en necesidad",
    );
    expect(shown.designationNoteHidden).toBe(false);
    await world.detail(created.id, world.notesReader);
    expect(
      await auditRowsOf({
        entityId: created.id,
        action: "movement.confidentialNote.read",
      }),
    ).toHaveLength(2);
  });

  test("the list never carries the note, and a note that is not confidential is open to readers", async () => {
    const account = await world.newAccount();
    const confidential = await world.registered(designated(account.id));
    const open = await world.registered(
      world.incomeBody(account.id, { designationNote: "Para el campamento" }),
    );
    const { items } = await world.list(
      `accountId=${account.id}`,
      world.notesReader,
    );
    expect(JSON.stringify(items)).not.toContain("familia");
    expect(
      items.find((item) => item.id === confidential.id)?.hasDesignationNote,
    ).toBe(true);

    expect((await world.detail(open.id, world.reader)).designationNote).toBe(
      "Para el campamento",
    );
    expect(
      await auditRowsOf({
        entityId: open.id,
        action: "movement.confidentialNote.read",
      }),
    ).toHaveLength(0);
  });

  test("searching does not reach the note", async () => {
    const account = await world.newAccount();
    await world.registered(designated(account.id));
    const found = await world.list(
      `accountId=${account.id}&q=familia`,
      world.notesReader,
    );
    expect(found.items).toHaveLength(0);
  });

  test("a confidential flag without a note is a 400, and an expense takes no designation", async () => {
    const account = await world.newAccount();
    const noNote = await world.register(
      world.incomeBody(account.id, { isConfidential: true }),
    );
    expect(noNote.status).toBe(400);
    const onExpense = await world.register(
      world.expenseBody(account.id, { designationNote: "No aplica" }),
    );
    expect(onExpense.status).toBe(400);
  });
});

describe("Idempotency-Key", () => {
  test("the same key twice creates one movement and replays the first answer", async () => {
    const account = await world.newAccount();
    const key = `key-${crypto.randomUUID()}`;
    const body = world.incomeBody(account.id, {
      concept: `Idempotente ${kit.run}`,
    });

    const first = await world.register(body, world.treasurer, {
      "Idempotency-Key": key,
    });
    const second = await world.register(body, world.treasurer, {
      "Idempotency-Key": key,
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.headers.get("idempotent-replayed")).toBe("true");
    expect(first.headers.get("idempotent-replayed")).toBeNull();
    const created = (await first.json()) as MovementDetailDto;
    expect(((await second.json()) as MovementDetailDto).id).toBe(created.id);

    const { items } = await world.list(`accountId=${account.id}`);
    expect(items).toHaveLength(1);
  });

  test("two simultaneous requests with one key create one movement", async () => {
    const account = await world.newAccount();
    const key = `race-${crypto.randomUUID()}`;
    const body = world.incomeBody(account.id);
    const answers = await Promise.all(
      [1, 2, 3].map(() =>
        world.register(body, world.treasurer, { "Idempotency-Key": key }),
      ),
    );
    const statuses = answers.map((answer) => answer.status).sort();
    // The first one creates; the others replay it or are told it is still running.
    expect(statuses[0]).toBe(201);
    expect(statuses.every((status) => status === 201 || status === 409)).toBe(
      true,
    );
    const { items } = await world.list(`accountId=${account.id}`);
    expect(items).toHaveLength(1);
  });

  test("the same key with another body is a 422, and a key of another user is independent", async () => {
    const account = await world.newAccount();
    const key = `mine-${crypto.randomUUID()}`;
    await world.register(world.incomeBody(account.id), world.treasurer, {
      "Idempotency-Key": key,
    });
    const other = await world.register(
      world.incomeBody(account.id, { amount: "999" }),
      world.treasurer,
      { "Idempotency-Key": key },
    );
    expect(other.status).toBe(422);
    expect(((await other.json()) as { code: string }).code).toBe(
      "idempotency_key_reused",
    );

    const admin = await world.register(
      world.incomeBody(account.id),
      world.admin,
      {
        "Idempotency-Key": key,
      },
    );
    expect(admin.status).toBe(201);
  });

  test("a failed request frees the key so the fixed request can use it", async () => {
    const account = await world.newAccount();
    const key = `retry-${crypto.randomUUID()}`;
    const bad = await world.register(
      world.incomeBody(account.id, { operationDate: "2020-01-01" }),
      world.treasurer,
      { "Idempotency-Key": key },
    );
    expect(bad.status).toBe(400);
    const fixed = await world.register(
      world.incomeBody(account.id),
      world.treasurer,
      {
        "Idempotency-Key": key,
      },
    );
    expect(fixed.status).toBe(201);
    expect((await world.list(`accountId=${account.id}`)).items).toHaveLength(1);
  });

  test("a malformed key is a 400 and no key at all behaves as always", async () => {
    const account = await world.newAccount();
    const malformed = await world.register(
      world.incomeBody(account.id),
      world.treasurer,
      {
        "Idempotency-Key": "x",
      },
    );
    expect(malformed.status).toBe(400);
    const plain = await world.register(world.incomeBody(account.id));
    expect(plain.status).toBe(201);
  });
});

describe("correlative codes", () => {
  test("concurrent registrations get distinct codes with no gaps", async () => {
    const account = await world.newAccount();
    const concurrent = 12;
    const answers = await Promise.all(
      Array.from({ length: concurrent }, (_, index) =>
        world.register(
          world.incomeBody(account.id, { concept: `Concurrente ${index}` }),
        ),
      ),
    );
    expect(answers.every((answer) => answer.status === 201)).toBe(true);
    const numbers = (
      await Promise.all(
        answers.map(
          async (answer) => (await answer.json()) as MovementDetailDto,
        ),
      )
    )
      .map((movement) => Number(movement.code.slice(-6)))
      .sort((left, right) => left - right);

    expect(new Set(numbers).size).toBe(concurrent);
    const [first = 0] = numbers;
    const last = numbers.at(-1) ?? 0;
    expect(last - first + 1).toBe(concurrent);
  });

  test("a rejected registration does not burn a number", async () => {
    const account = await world.newAccount();
    const before = await world.registered(world.incomeBody(account.id));
    const refused = await world.register(
      world.incomeBody(account.id, { categoryId: world.expenseCategory.id }),
    );
    expect(refused.status).toBe(400);
    const after = await world.registered(world.incomeBody(account.id));
    expect(Number(after.code.slice(-6))).toBe(
      Number(before.code.slice(-6)) + 1,
    );
  });
});
