import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type BankDto,
  grant,
  PERMISSIONS,
  type TreasuryAccountDto,
  type TreasuryAccountListDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";

let organizationId = "";
let treasurer = "";
let movementsReader = "";
let outsider = "";
let catalogBankId = "";
let foreignBankId = "";

beforeAll(async () => {
  organizationId = await kit.organizationId();
  treasurer = await kit.cookieFor("accounts-treasurer", [
    grant(PERMISSIONS.accounts.view),
    grant(PERMISSIONS.accounts.create),
    grant(PERMISSIONS.accounts.edit),
    grant(PERMISSIONS.accounts.delete),
  ]);
  movementsReader = await kit.cookieFor("accounts-movements-reader", [
    grant(PERMISSIONS.movements.view),
  ]);
  outsider = await kit.cookieFor("accounts-outsider", [
    grant(PERMISSIONS.vouchers.view),
  ]);
  const { country } = await db.organization.findUniqueOrThrow({
    where: { id: organizationId },
  });
  const catalogBank = await db.bank.create({
    data: { organizationId: null, country, name: `Catalog bank ${kit.run}` },
  });
  const foreignBank = await db.bank.create({
    data: {
      organizationId: null,
      country: "AR",
      name: `Foreign bank ${kit.run}`,
    },
  });
  catalogBankId = catalogBank.id;
  foreignBankId = foreignBank.id;
  kit.trackBank(catalogBankId);
  kit.trackBank(foreignBankId);
});

afterAll(() => kit.cleanup());

const accountName = (label: string) => `${label} ${kit.run}`;

async function createAccount(
  body: Record<string, unknown>,
  cookie = treasurer,
): Promise<Response> {
  const res = await kit.call("POST", "/treasury/accounts", { cookie, body });
  if (res.status === 201) {
    kit.trackAccount(((await res.clone().json()) as { id: string }).id);
  }
  return res;
}

const cashBody = (label: string, overrides: Record<string, unknown> = {}) => ({
  kind: "cash",
  name: accountName(label),
  currency: "UYU",
  openingBalance: "1500",
  ...overrides,
});

describe("POST /treasury/accounts", () => {
  test("creates a cash account with its opening balance and audits it", async () => {
    const res = await createAccount(cashBody("Caja"));
    expect(res.status).toBe(201);
    const account = (await res.json()) as TreasuryAccountDto;
    expect(account).toMatchObject({
      name: accountName("Caja"),
      kind: "cash",
      bankId: null,
      bankName: null,
      currency: "UYU",
      openingBalance: "1500.0000",
      version: 1,
      archivedAt: null,
    });

    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit).toMatchObject({
      action: "treasuryAccount.created",
      entityType: "treasuryAccount",
      entityId: account.id,
    });
    expect(audit?.after).toMatchObject({ openingBalance: "1500.0000" });
  });

  test("a bank account names a bank of the catalog, with number and holder", async () => {
    const res = await createAccount({
      kind: "bank",
      name: accountName("BROU UYU"),
      currency: "UYU",
      bankId: catalogBankId,
      number: "001-123456-00001",
      holder: "Iglesia El Ancla",
      openingBalance: "-20.5",
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      kind: "bank",
      bankId: catalogBankId,
      bankName: `Catalog bank ${kit.run}`,
      number: "001-123456-00001",
      holder: "Iglesia El Ancla",
      openingBalance: "-20.5000",
    });
  });

  test("a bank account without a bank, or cash with one, is refused", async () => {
    const noBank = await createAccount({
      kind: "bank",
      name: accountName("Sin banco"),
      currency: "UYU",
    });
    expect(noBank.status).toBe(400);
    const cashWithBank = await createAccount(
      cashBody("Caja con banco", { bankId: catalogBankId }),
    );
    expect(cashWithBank.status).toBe(400);
    const cashWithNumber = await createAccount(
      cashBody("Caja con numero", { number: "123" }),
    );
    expect(cashWithNumber.status).toBe(400);
  });

  test("a bank of another country, or an unknown one, is invalid_bank", async () => {
    for (const bankId of [foreignBankId, UNKNOWN_ID]) {
      const res = await createAccount({
        kind: "bank",
        name: accountName("Banco ajeno"),
        currency: "UYU",
        bankId,
      });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { code: string }).code).toBe(
        "invalid_bank",
      );
    }
  });

  test("the currency must be one the organization uses", async () => {
    const res = await createAccount(cashBody("Euros", { currency: "EUR" }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { code: string }).code).toBe(
      "currency_not_enabled",
    );
    const malformed = await createAccount(
      cashBody("Minuscula", { currency: "uyu" }),
    );
    expect(malformed.status).toBe(400);
  });

  test("the opening balance travels as a decimal string", async () => {
    for (const openingBalance of ["12,5", "abc", "1.23456", 100]) {
      const res = await createAccount(cashBody("Monto", { openingBalance }));
      expect(res.status).toBe(400);
    }
  });

  test("a name already in use (without regard to case) is a 409", async () => {
    expect((await createAccount(cashBody("Duplicada"))).status).toBe(201);
    const res = await createAccount(
      cashBody("Duplicada", { name: accountName("DUPLICADA") }),
    );
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      "account_name_taken",
    );
  });

  test("accounts:edit alone cannot create", async () => {
    const editor = await kit.cookieFor("accounts-editor-only", [
      grant(PERMISSIONS.accounts.edit),
    ]);
    expect((await createAccount(cashBody("Sin permiso"), editor)).status).toBe(
      403,
    );
  });
});

describe("GET /treasury/accounts", () => {
  test("lists the accounts for whoever reads accounts or movements", async () => {
    const created = (await (
      await createAccount(cashBody("Listada"))
    ).json()) as TreasuryAccountDto;
    for (const cookie of [treasurer, movementsReader]) {
      const res = await kit.call("GET", "/treasury/accounts", { cookie });
      expect(res.status).toBe(200);
      const ids = ((await res.json()) as TreasuryAccountListDto).items.map(
        (item) => item.id,
      );
      expect(ids).toContain(created.id);
    }
  });

  test("a user with neither permission gets a 403", async () => {
    const res = await kit.call("GET", "/treasury/accounts", {
      cookie: outsider,
    });
    expect(res.status).toBe(403);
  });
});

describe("PATCH /treasury/accounts/:id", () => {
  async function makeAccount(label: string): Promise<TreasuryAccountDto> {
    return (await (
      await createAccount(cashBody(label))
    ).json()) as TreasuryAccountDto;
  }

  test("replaces the editable fields, bumps the version and audits before and after", async () => {
    const account = await makeAccount("Editable");
    const res = await kit.call("PATCH", `/treasury/accounts/${account.id}`, {
      cookie: treasurer,
      body: {
        name: accountName("Editada"),
        holder: "Tesorería",
        openingBalance: "2000.25",
        version: account.version,
      },
    });
    expect(res.status).toBe(200);
    const updated = (await res.json()) as TreasuryAccountDto;
    expect(updated).toMatchObject({
      name: accountName("Editada"),
      holder: "Tesorería",
      openingBalance: "2000.2500",
      kind: "cash",
      currency: "UYU",
      version: account.version + 1,
    });

    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("treasuryAccount.updated");
    expect(audit?.before).toMatchObject({ name: accountName("Editable") });
    expect(audit?.after).toMatchObject({ name: accountName("Editada") });
  });

  test("the kind and the currency cannot be sent", async () => {
    const account = await makeAccount("Fija");
    const res = await kit.call("PATCH", `/treasury/accounts/${account.id}`, {
      cookie: treasurer,
      body: { name: account.name, currency: "USD", version: account.version },
    });
    expect(res.status).toBe(400);
  });

  test("a stale version is a 409", async () => {
    const account = await makeAccount("Vieja");
    const res = await kit.call("PATCH", `/treasury/accounts/${account.id}`, {
      cookie: treasurer,
      body: { name: accountName("Nueva"), version: account.version + 5 },
    });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe("stale_version");
  });

  test("a cash account cannot be given a bank, nor a bank account lose it", async () => {
    const cash = await makeAccount("Efectivo");
    const toBank = await kit.call("PATCH", `/treasury/accounts/${cash.id}`, {
      cookie: treasurer,
      body: { name: cash.name, bankId: catalogBankId, version: cash.version },
    });
    expect(toBank.status).toBe(400);
    expect(((await toBank.json()) as { code: string }).code).toBe(
      "invalid_bank_fields",
    );

    const bank = (await (
      await createAccount({
        kind: "bank",
        name: accountName("Banco fijo"),
        currency: "USD",
        bankId: catalogBankId,
      })
    ).json()) as TreasuryAccountDto;
    const withoutBank = await kit.call(
      "PATCH",
      `/treasury/accounts/${bank.id}`,
      {
        cookie: treasurer,
        body: { name: bank.name, version: bank.version },
      },
    );
    expect(withoutBank.status).toBe(400);
  });

  test("renaming to another account's name is a 409", async () => {
    const first = await makeAccount("Primera");
    const second = await makeAccount("Segunda");
    const res = await kit.call("PATCH", `/treasury/accounts/${second.id}`, {
      cookie: treasurer,
      body: { name: first.name, version: second.version },
    });
    expect(res.status).toBe(409);
  });

  test("an unknown id is a 404", async () => {
    const res = await kit.call("PATCH", `/treasury/accounts/${UNKNOWN_ID}`, {
      cookie: treasurer,
      body: { name: "x", version: 1 },
    });
    expect(res.status).toBe(404);
  });
});

describe("archiving an account", () => {
  test("archive hides it from the list, unarchive brings it back, both audited", async () => {
    const account = (await (
      await createAccount(cashBody("Archivable"))
    ).json()) as TreasuryAccountDto;

    const archived = await kit.call(
      "POST",
      `/treasury/accounts/${account.id}/archive`,
      { cookie: treasurer, body: { version: account.version } },
    );
    expect(archived.status).toBe(200);
    const archivedDto = (await archived.json()) as TreasuryAccountDto;
    expect(archivedDto.archivedAt).not.toBeNull();
    expect(archivedDto.version).toBe(account.version + 1);
    const [archiveAudit] = await auditRowsOf({
      requestId: requestIdOf(archived),
    });
    expect(archiveAudit?.action).toBe("treasuryAccount.archived");

    const idsOf = async (query: string): Promise<string[]> =>
      (
        (await (
          await kit.call("GET", `/treasury/accounts${query}`, {
            cookie: treasurer,
          })
        ).json()) as TreasuryAccountListDto
      ).items.map((item) => item.id);
    expect(await idsOf("")).not.toContain(account.id);
    expect(await idsOf("?includeArchived=true")).toContain(account.id);

    const restored = await kit.call(
      "POST",
      `/treasury/accounts/${account.id}/unarchive`,
      { cookie: treasurer, body: { version: archivedDto.version } },
    );
    expect(restored.status).toBe(200);
    expect(
      ((await restored.json()) as TreasuryAccountDto).archivedAt,
    ).toBeNull();
    const [restoreAudit] = await auditRowsOf({
      requestId: requestIdOf(restored),
    });
    expect(restoreAudit?.action).toBe("treasuryAccount.unarchived");
    expect(await idsOf("")).toContain(account.id);
  });

  test("asking for the state it already has changes nothing and writes no audit", async () => {
    const account = (await (
      await createAccount(cashBody("Idempotente"))
    ).json()) as TreasuryAccountDto;
    const res = await kit.call(
      "POST",
      `/treasury/accounts/${account.id}/unarchive`,
      { cookie: treasurer, body: { version: account.version } },
    );
    expect(res.status).toBe(200);
    expect(((await res.json()) as TreasuryAccountDto).version).toBe(
      account.version,
    );
    expect(await auditRowsOf({ requestId: requestIdOf(res) })).toEqual([]);
  });

  test("archiving needs accounts:delete and a current version", async () => {
    const account = (await (
      await createAccount(cashBody("Protegida"))
    ).json()) as TreasuryAccountDto;
    const editor = await kit.cookieFor("accounts-no-delete", [
      grant(PERMISSIONS.accounts.view),
      grant(PERMISSIONS.accounts.edit),
    ]);
    const denied = await kit.call(
      "POST",
      `/treasury/accounts/${account.id}/archive`,
      { cookie: editor, body: { version: account.version } },
    );
    expect(denied.status).toBe(403);

    const stale = await kit.call(
      "POST",
      `/treasury/accounts/${account.id}/archive`,
      { cookie: treasurer, body: { version: account.version + 3 } },
    );
    expect(stale.status).toBe(409);
  });
});

describe("/treasury/banks", () => {
  test("lists the catalog of the country and the church's own banks", async () => {
    const created = await kit.call("POST", "/treasury/banks", {
      cookie: treasurer,
      body: { name: `Banco propio ${kit.run}` },
    });
    expect(created.status).toBe(201);
    const bank = (await created.json()) as BankDto;
    kit.trackBank(bank.id);
    expect(bank).toMatchObject({
      name: `Banco propio ${kit.run}`,
      country: "UY",
      custom: true,
    });
    const [audit] = await auditRowsOf({ requestId: requestIdOf(created) });
    expect(audit).toMatchObject({ action: "bank.created", entityId: bank.id });

    const res = await kit.call("GET", "/treasury/banks", {
      cookie: movementsReader,
    });
    expect(res.status).toBe(200);
    const items = ((await res.json()) as { items: BankDto[] }).items;
    expect(items.find((item) => item.id === bank.id)?.custom).toBe(true);
    expect(items.find((item) => item.id === catalogBankId)?.custom).toBe(false);
    expect(items.map((item) => item.id)).not.toContain(foreignBankId);
  });

  test("a name that the catalog or the church already has is a 409", async () => {
    const res = await kit.call("POST", "/treasury/banks", {
      cookie: treasurer,
      body: { name: `catalog BANK ${kit.run}` },
    });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      "bank_name_taken",
    );
  });

  test("creating a bank needs accounts:create", async () => {
    const res = await kit.call("POST", "/treasury/banks", {
      cookie: movementsReader,
      body: { name: `Otro banco ${kit.run}` },
    });
    expect(res.status).toBe(403);
  });
});
