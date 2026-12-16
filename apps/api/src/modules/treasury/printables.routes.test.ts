import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type CashVoucherDto,
  grant,
  type LedgerAccountDto,
  type MovementDetailDto,
  PERMISSIONS,
  type PendingDocumentsDto,
  type TreasuryAccountDto,
  type TreasuryLedgerDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";
const HASH_LENGTH = 64;

let world: MovementWorld;
let exporter = "";
let reader = "";
let bankId = "";

beforeAll(async () => {
  world = await createMovementWorld(kit);
  // Printing is its own permission: this one reads nothing else of the books.
  exporter = await kit.cookieFor("print-exporter", [
    grant(PERMISSIONS.reports.export),
  ]);
  reader = await kit.cookieFor("print-reader", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.reports.view),
  ]);
  const { country } = await db.organization.findUniqueOrThrow({
    where: { id: await kit.organizationId() },
  });
  const bank = await db.bank.create({
    data: { organizationId: null, country, name: `Print bank ${kit.run}` },
  });
  bankId = bank.id;
  kit.trackBank(bankId);
});

afterAll(() => kit.cleanup());

const ledgerPath = (query: string) => `/treasury/ledger?${query}`;

async function ledger(
  query: string,
  cookie = exporter,
): Promise<TreasuryLedgerDto> {
  const res = await kit.call("GET", ledgerPath(query), { cookie });
  if (res.status !== 200) throw new Error(`Ledger failed: ${await res.text()}`);
  return (await res.json()) as TreasuryLedgerDto;
}

/** The page of one account in a book. */
function pageOf(book: TreasuryLedgerDto, accountId: string): LedgerAccountDto {
  const page = book.sections
    .flatMap((section) => section.accounts)
    .find((account) => account.accountId === accountId);
  if (!page) throw new Error("The account has no page in the book");
  return page;
}

async function bankAccount(
  openingBalance = "0",
  currency = "UYU",
): Promise<TreasuryAccountDto> {
  const res = await kit.call("POST", "/treasury/accounts", {
    cookie: world.admin,
    body: {
      kind: "bank",
      name: `Print bank account ${kit.run} ${currency} ${crypto.randomUUID().slice(0, 4)}`,
      currency,
      bankId,
      number: "001-555",
      openingBalance,
    },
  });
  if (res.status !== 201) {
    throw new Error(`Bank account was not created: ${await res.text()}`);
  }
  const account = (await res.json()) as TreasuryAccountDto;
  kit.trackAccount(account.id);
  return account;
}

const daysFromNow = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const voidBody = (entry: MovementDetailDto) => ({
  version: entry.version,
  reason: "Se cargó dos veces",
});

describe("GET /treasury/ledger", () => {
  test("opens with the balance of the day before, runs the balance row by row and closes where the balance endpoint says", async () => {
    const cash = await world.newAccount({ openingBalance: "1000" });
    await world.registered(
      world.incomeBody(cash.id, {
        amount: "200",
        operationDate: "2026-02-20",
      }),
    );
    const offering = await world.registered(
      world.incomeBody(cash.id, {
        amount: "300",
        operationDate: "2026-03-05",
        concept: "Ofrenda de marzo",
      }),
    );
    await world.registered(
      world.expenseBody(cash.id, {
        amount: "120",
        operationDate: "2026-03-10",
        budgetApproved: true,
        concept: "Reparación del techo",
        counterpartyName: "Techos SA",
      }),
    );
    // Dated after the period: it must not leak into it.
    await world.registered(
      world.incomeBody(cash.id, { amount: "9", operationDate: "2026-04-02" }),
    );

    const book = await ledger(
      `from=2026-03-01&to=2026-03-31&accountId=${cash.id}`,
    );
    const page = pageOf(book, cash.id);
    expect(page).toMatchObject({
      kind: "cash",
      currency: "UYU",
      openingBalance: "1200.0000",
      totalIn: "300.0000",
      totalOut: "120.0000",
      closingBalance: "1380.0000",
    });
    expect(page.rows.map((row) => row.balance)).toEqual([
      "1500.0000",
      "1380.0000",
    ]);
    expect(page.rows[0]).toMatchObject({
      movementId: offering.id,
      code: offering.code,
      operationDate: "2026-03-05",
      kind: "income",
      concept: "Ofrenda de marzo",
      amountIn: "300.0000",
      amountOut: null,
      voided: false,
      counterEntry: false,
    });
    expect(page.rows[1]).toMatchObject({
      kind: "expense",
      amountIn: null,
      amountOut: "120.0000",
      counterpartyName: "Techos SA",
    });
    expect(page.closingBalance).toBe(
      await world.balanceOf(cash.id, "2026-03-31"),
    );
    expect(book.rowCount).toBe(2);
    expect(book.totals).toEqual([
      {
        currency: "UYU",
        openingBalance: "1200.0000",
        totalIn: "300.0000",
        totalOut: "120.0000",
        closingBalance: "1380.0000",
      },
    ]);
  });

  test("a period that starts with the books folds the opening balance into the opening, not into the movements", async () => {
    const cash = await world.newAccount({ openingBalance: "750.5" });
    const book = await ledger(
      `from=2024-01-01&to=2024-06-30&accountId=${cash.id}`,
    );
    expect(pageOf(book, cash.id)).toMatchObject({
      openingBalance: "750.5000",
      totalIn: "0.0000",
      totalOut: "0.0000",
      closingBalance: "750.5000",
      rows: [],
    });
    const before = await ledger(
      `from=2023-01-01&to=2023-12-31&accountId=${cash.id}`,
    );
    expect(pageOf(before, cash.id).closingBalance).toBe("0.0000");
  });

  test("keeps cash and bank in their own books, with a total per currency", async () => {
    const cash = await world.newAccount({ openingBalance: "100" });
    const safe = await world.newAccount({ kind: "safe", openingBalance: "50" });
    const bank = await bankAccount("10");
    const usd = await bankAccount("5", "USD");
    const book = await ledger("from=2026-03-01&to=2026-03-31");
    const cashSection = book.sections.find((s) => s.section === "cash");
    const bankSection = book.sections.find((s) => s.section === "bank");
    expect(cashSection?.accounts.map((a) => a.accountId)).toEqual(
      expect.arrayContaining([cash.id, safe.id]),
    );
    expect(bankSection?.accounts.map((a) => a.accountId)).toEqual(
      expect.arrayContaining([bank.id, usd.id]),
    );
    expect(pageOf(book, bank.id)).toMatchObject({
      kind: "bank",
      bankName: `Print bank ${kit.run}`,
      number: "001-555",
    });
    const usdTotal = book.totals.find((total) => total.currency === "USD");
    expect(Number(usdTotal?.closingBalance)).toBeGreaterThanOrEqual(5);
    // Currencies are never added together: UYU and USD are separate lines.
    expect(new Set(book.totals.map((total) => total.currency)).size).toBe(
      book.totals.length,
    );
  });

  test("a transfer shows on both accounts and the totals of the pair stay put", async () => {
    const cash = await world.newAccount({ openingBalance: "1000" });
    const bank = await bankAccount("0");
    await world.registered({
      kind: "account_transfer",
      accountId: cash.id,
      toAccountId: bank.id,
      operationDate: "2026-03-12",
      amount: "400",
      concept: "Depósito de la ofrenda",
    });
    const book = await ledger("from=2026-03-01&to=2026-03-31");
    expect(pageOf(book, cash.id)).toMatchObject({
      totalOut: "400.0000",
      closingBalance: "600.0000",
    });
    expect(pageOf(book, bank.id)).toMatchObject({
      totalIn: "400.0000",
      closingBalance: "400.0000",
    });
    expect(pageOf(book, bank.id).rows[0]).toMatchObject({
      kind: "account_transfer",
      amountIn: "400.0000",
    });
  });

  test("a pending expense never counted, so it is not in the book", async () => {
    const cash = await world.newAccount({ openingBalance: "100" });
    await world.registered(world.expenseBody(cash.id, { amount: "60" }));
    const page = pageOf(
      await ledger(`from=2026-03-01&to=2026-03-31&accountId=${cash.id}`),
      cash.id,
    );
    expect(page.rows).toEqual([]);
    expect(page.closingBalance).toBe("100.0000");
  });

  test("a cancelled entry stays next to its counter-entry and the closing balance is whole again", async () => {
    const cash = await world.newAccount({ openingBalance: "100" });
    const entry = await world.registered(
      world.incomeBody(cash.id, {
        amount: "50",
        operationDate: daysFromNow(-3),
      }),
    );
    const res = await kit.call("POST", `/treasury/movements/${entry.id}/void`, {
      cookie: world.treasurer,
      body: voidBody(entry),
    });
    expect(res.status).toBe(200);
    const page = pageOf(
      await ledger(
        `from=${daysFromNow(-10)}&to=${daysFromNow(1)}&accountId=${cash.id}`,
      ),
      cash.id,
    );
    expect(page.rows).toHaveLength(2);
    expect(page.rows.find((row) => row.movementId === entry.id)).toMatchObject({
      voided: true,
      counterEntry: false,
    });
    expect(page.rows.find((row) => row.counterEntry)).toMatchObject({
      voided: false,
      amountOut: "50.0000",
    });
    expect(page.closingBalance).toBe("100.0000");
  });

  test("an unknown account is 404; a reversed or too long period is 400", async () => {
    const missing = await kit.call(
      "GET",
      ledgerPath(`from=2026-03-01&to=2026-03-31&accountId=${UNKNOWN_ID}`),
      { cookie: exporter },
    );
    expect(missing.status).toBe(404);
    for (const query of [
      "from=2026-03-31&to=2026-03-01",
      "from=2026-01-01&to=2027-01-02",
      "from=2026-03-01",
      "from=2026-03-01&to=2026-03-31&format=docx",
    ]) {
      const res = await kit.call("GET", ledgerPath(query), {
        cookie: exporter,
      });
      expect({ query, status: res.status }).toEqual({ query, status: 400 });
    }
  });

  test("printing needs reports:export: reading the books is not enough", async () => {
    const res = await kit.call(
      "GET",
      ledgerPath("from=2026-03-01&to=2026-03-31"),
      { cookie: reader },
    );
    expect(res.status).toBe(403);
    const anonymous = await kit.call(
      "GET",
      ledgerPath("from=2026-03-01&to=2026-03-31"),
    );
    expect(anonymous.status).toBe(401);
  });

  test("carries the legal head, the number, the day of issue and who took it out", async () => {
    const book = await ledger("from=2026-03-01&to=2026-03-31");
    expect(book.documentNumber).toBe("LT-20260301-20260331");
    expect(book.issueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Date.parse(book.issuedAt)).not.toBeNaN();
    expect(book.issuedByName).toEqual(expect.any(String));
    expect(Object.keys(book.issuer).sort()).toEqual([
      "legalAddress",
      "legalName",
      "legalPersonhoodNumber",
      "taxId",
    ]);
  });

  test("audits each extraction with its parameters, format, row count and the hash of the data", async () => {
    const cash = await world.newAccount({ openingBalance: "10" });
    await world.registered(
      world.incomeBody(cash.id, { operationDate: "2026-03-05" }),
    );
    const res = await kit.call(
      "GET",
      ledgerPath(
        `from=2026-03-01&to=2026-03-31&accountId=${cash.id}&format=pdf`,
      ),
      { cookie: exporter },
    );
    expect(res.status).toBe(200);
    const [audit] = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "report.exported",
    });
    expect(audit).toMatchObject({
      outcome: "success",
      metadata: {
        report: "treasury_ledger",
        entityLabel: "LT-20260301-20260331",
        parameters: {
          from: "2026-03-01",
          to: "2026-03-31",
          accountId: cash.id,
        },
        format: "pdf",
        rowCount: 1,
      },
    });
    const hash = (audit?.metadata as { dataHash: string }).dataHash;
    expect(hash).toHaveLength(HASH_LENGTH);

    const refused = await kit.call(
      "GET",
      ledgerPath("from=2026-03-01&to=2026-03-31"),
      { cookie: reader },
    );
    expect(
      await auditRowsOf({
        requestId: requestIdOf(refused),
        action: "report.exported",
      }),
    ).toHaveLength(0);
  });

  test("the default format is print", async () => {
    const cash = await world.newAccount();
    const res = await kit.call(
      "GET",
      ledgerPath(`from=2026-03-01&to=2026-03-31&accountId=${cash.id}`),
      { cookie: exporter },
    );
    const [audit] = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "report.exported",
    });
    expect(audit?.metadata).toMatchObject({ format: "print", rowCount: 0 });
  });
});

describe("GET /treasury/movements/:id/document", () => {
  const voucherPath = (id: string, query = "") =>
    `/treasury/movements/${id}/document${query}`;

  test("a posted expense has its cash voucher, numbered with the code of the entry", async () => {
    const account = await world.newAccount({ openingBalance: "500" });
    const expense = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        amount: "85.5",
        description: "Pintura para el salón",
        paymentMethod: "cash",
        documentType: "cash_voucher",
        documentNumber: "CC-1",
        signedByName: "Lucía Pérez",
        counterpartyTaxId: "211234560018",
      }),
    );
    const res = await kit.call("GET", voucherPath(expense.id), {
      cookie: exporter,
    });
    expect(res.status).toBe(200);
    const voucher = (await res.json()) as CashVoucherDto;
    expect(voucher.documentNumber).toBe(expense.code);
    expect(voucher.issuer).toBeDefined();
    expect(voucher.issuedByName).toEqual(expect.any(String));
    expect(voucher.entry).toMatchObject({
      movementId: expense.id,
      code: expense.code,
      kind: "expense",
      direction: "out",
      amount: "85.5000",
      currency: "UYU",
      concept: "Compra de insumos",
      description: "Pintura para el salón",
      counterpartyName: "Ferretería Central",
      counterpartyTaxId: "211234560018",
      paymentMethod: "cash",
      documentType: "cash_voucher",
      documentNumber: "CC-1",
      documentStatus: "presented",
      signedByName: "Lucía Pérez",
      fundName: world.generalFund.name,
      accountName: account.name,
    });
  });

  test("an income has one too, and each extraction is audited against the entry", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    const res = await kit.call("GET", voucherPath(income.id, "?format=pdf"), {
      cookie: exporter,
    });
    expect(res.status).toBe(200);
    const [audit] = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "report.exported",
    });
    expect(audit).toMatchObject({
      entityType: "movement",
      entityId: income.id,
      metadata: {
        report: "cash_voucher",
        entityLabel: income.code,
        format: "pdf",
        rowCount: 1,
      },
    });
  });

  test("a transfer, a pending expense, a cancelled entry and a counter-entry have none", async () => {
    const cash = await world.newAccount({ openingBalance: "500" });
    const other = await world.newAccount();
    const transfer = await world.registered({
      kind: "account_transfer",
      accountId: cash.id,
      toAccountId: other.id,
      operationDate: "2026-03-12",
      amount: "10",
      concept: "Traspaso",
    });
    const pending = await world.registered(world.expenseBody(cash.id));
    const cancelled = await world.registered(world.incomeBody(cash.id));
    await kit.call("POST", `/treasury/movements/${cancelled.id}/void`, {
      cookie: world.treasurer,
      body: voidBody(cancelled),
    });
    const counterEntry = (await world.detail(cancelled.id)).linked[0];
    for (const id of [
      transfer.id,
      pending.id,
      cancelled.id,
      counterEntry?.id ?? UNKNOWN_ID,
    ]) {
      const res = await kit.call("GET", voucherPath(id), { cookie: exporter });
      expect(res.status).toBe(409);
      expect(((await res.json()) as { code: string }).code).toBe(
        "voucher_not_available",
      );
    }
  });

  test("an unknown entry is 404 and the permission is reports:export", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    const unknown = await kit.call("GET", voucherPath(UNKNOWN_ID), {
      cookie: exporter,
    });
    expect(unknown.status).toBe(404);
    const denied = await kit.call("GET", voucherPath(income.id), {
      cookie: world.treasurer,
    });
    expect(denied.status).toBe(403);
  });
});

describe("GET /treasury/movements/pending-documents", () => {
  const pendingPath = (query = "") =>
    `/treasury/movements/pending-documents${query ? `?${query}` : ""}`;

  async function pending(query = "", cookie = exporter) {
    const res = await kit.call("GET", pendingPath(query), { cookie });
    if (res.status !== 200) {
      throw new Error(`Pending list failed: ${await res.text()}`);
    }
    return (await res.json()) as PendingDocumentsDto;
  }

  test("lists the posted expenses that went out without their backing, oldest first", async () => {
    const account = await world.newAccount({ openingBalance: "1000" });
    const older = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        operationDate: "2026-01-10",
        amount: "30",
        documentNote: "El proveedor no dio factura",
      }),
    );
    const newer = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        operationDate: "2026-02-10",
        amount: "20",
      }),
    );
    const presented = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        documentType: "invoice",
        documentNumber: "A-1",
      }),
    );
    const stillVoting = await world.registered(world.expenseBody(account.id));
    const cancelled = await world.registered(
      world.expenseBody(account.id, { budgetApproved: true }),
    );
    await kit.call("POST", `/treasury/movements/${cancelled.id}/void`, {
      cookie: world.treasurer,
      body: voidBody(cancelled),
    });
    const scheduled = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        operationDate: "2099-01-01",
      }),
    );
    const income = await world.registered(
      world.incomeBody(account.id, {
        documentStatus: "pending",
        documentNote: "Sin recibo",
      }),
    );

    const list = await pending();
    const mine = list.rows.filter((row) => row.accountName === account.name);
    expect(mine.map((row) => row.movementId)).toEqual([older.id, newer.id]);
    expect(mine[0]).toMatchObject({
      code: older.code,
      operationDate: "2026-01-10",
      concept: "Compra de insumos",
      counterpartyName: "Ferretería Central",
      documentNote: "El proveedor no dio factura",
      currency: "UYU",
      amount: "30.0000",
    });
    expect(mine[0]?.daysPending).toBeGreaterThan(0);
    const listed = new Set(list.rows.map((row) => row.movementId));
    for (const left of [presented, stillVoting, cancelled, scheduled, income]) {
      expect(listed.has(left.id)).toBe(false);
    }
    expect(list.rowCount).toBe(list.rows.length);
    const uyu = list.totals.find((total) => total.currency === "UYU");
    expect(uyu?.count).toBeGreaterThanOrEqual(2);
    expect(list.documentNumber).toBe(
      `CF-${list.issueDate.replaceAll("-", "")}`,
    );
  });

  test("narrows by operation date and totals each currency apart", async () => {
    const uyu = await world.newAccount({ openingBalance: "1000" });
    const usd = await world.newAccount({
      currency: "USD",
      openingBalance: "1000",
    });
    await world.registered(
      world.expenseBody(uyu.id, {
        budgetApproved: true,
        operationDate: "2025-07-01",
        amount: "11",
      }),
    );
    await world.registered(
      world.expenseBody(usd.id, {
        budgetApproved: true,
        operationDate: "2025-07-02",
        amount: "4",
      }),
    );
    const july = await pending("from=2025-07-01&to=2025-07-31");
    const names = july.rows.map((row) => row.accountName);
    expect(names).toEqual(expect.arrayContaining([uyu.name, usd.name]));
    expect(
      july.rows.every((row) => row.operationDate.startsWith("2025-07")),
    ).toBe(true);
    expect(july.from).toBe("2025-07-01");
    expect(july.to).toBe("2025-07-31");
    expect(july.totals.map((total) => total.currency)).toEqual(
      expect.arrayContaining(["UYU", "USD"]),
    );
    const august = await pending("from=2025-08-01&to=2025-08-31");
    expect(
      august.rows.find((row) => row.accountName === uyu.name),
    ).toBeUndefined();
  });

  test("does not collide with the entry route and needs reports:export", async () => {
    const reachesTheList = await kit.call("GET", pendingPath(), {
      cookie: exporter,
    });
    expect(reachesTheList.status).toBe(200);
    const denied = await kit.call("GET", pendingPath(), { cookie: reader });
    expect(denied.status).toBe(403);
    const reversed = await kit.call(
      "GET",
      pendingPath("from=2026-03-02&to=2026-03-01"),
      { cookie: exporter },
    );
    expect(reversed.status).toBe(400);
  });

  test("audits the extraction with its filters and row count", async () => {
    const account = await world.newAccount({ openingBalance: "100" });
    await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        operationDate: "2025-09-05",
      }),
    );
    const res = await kit.call(
      "GET",
      pendingPath("from=2025-09-01&to=2025-09-30&format=csv"),
      { cookie: exporter },
    );
    const body = (await res.json()) as PendingDocumentsDto;
    const [audit] = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "report.exported",
    });
    expect(audit).toMatchObject({
      metadata: {
        report: "pending_documents",
        parameters: { from: "2025-09-01", to: "2025-09-30" },
        format: "csv",
        rowCount: body.rowCount,
      },
    });
    expect((audit?.metadata as { dataHash: string }).dataHash).toHaveLength(
      HASH_LENGTH,
    );
  });
});
