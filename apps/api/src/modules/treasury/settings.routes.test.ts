import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  grant,
  PERMISSIONS,
  type TreasuryCurrenciesDto,
  type TreasuryLegalDto,
  type TreasurySettingsDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();

let organizationId = "";
let adminCookie = "";
let readerCookie = "";
let accountsEditorCookie = "";
let originalSettings: Awaited<
  ReturnType<typeof db.treasurySettings.findUnique>
>;
let originalLegal: TreasuryLegalDto;
let originalCurrencies: string[] = [];
let settingsReaderCookie = "";

beforeAll(async () => {
  organizationId = await kit.organizationId();
  adminCookie = await kit.adminCookie();
  readerCookie = await kit.cookieFor("settings-reader", [
    grant(PERMISSIONS.accounts.view),
  ]);
  accountsEditorCookie = await kit.cookieFor("settings-accounts-editor", [
    grant(PERMISSIONS.accounts.view),
    grant(PERMISSIONS.accounts.edit),
  ]);
  settingsReaderCookie = await kit.cookieFor("settings-viewer", [
    grant(PERMISSIONS.settings.view),
  ]);
  originalSettings = await db.treasurySettings.findUnique({
    where: { organizationId },
  });
  const organization = await db.organization.findUniqueOrThrow({
    where: { id: organizationId },
  });
  originalCurrencies = organization.currencies;
  originalLegal = {
    legalName: organization.legalName,
    taxId: organization.taxId,
    legalPersonhoodNumber: organization.legalPersonhoodNumber,
    legalAddress: organization.legalAddress,
  };
});

afterAll(async () => {
  await db.treasurySettings.deleteMany({ where: { organizationId } });
  if (originalSettings) {
    await db.treasurySettings.create({ data: originalSettings });
  }
  await db.organization.update({
    where: { id: organizationId },
    data: { ...originalLegal, currencies: originalCurrencies },
  });
  await kit.cleanup();
});

async function readSettings(
  cookie = adminCookie,
): Promise<TreasurySettingsDto> {
  const res = await kit.call("GET", "/treasury/settings", { cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as TreasurySettingsDto;
}

const validSettings = (
  version: number,
  overrides: Record<string, unknown> = {},
) => ({
  startDate: "2024-01-01",
  approvalQuorum: 3,
  retentionYears: 5,
  version,
  ...overrides,
});

describe("treasury settings", () => {
  test("a user who can read accounts reads the parameters", async () => {
    const settings = await readSettings(readerCookie);
    expect(settings.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(settings.approvalQuorum).toBeGreaterThanOrEqual(1);
    expect(settings.retentionYears).toBeGreaterThanOrEqual(5);
  });

  test("accounts:edit is not enough to change them", async () => {
    const res = await kit.call("PATCH", "/treasury/settings", {
      cookie: accountsEditorCookie,
      body: validSettings((await readSettings()).version),
    });
    expect(res.status).toBe(403);
  });

  test("saving changes the values, bumps the version and is audited", async () => {
    const before = await readSettings();
    const res = await kit.call("PATCH", "/treasury/settings", {
      cookie: adminCookie,
      body: validSettings(before.version, {
        approvalQuorum: 4,
        retentionYears: 7,
      }),
    });
    expect(res.status).toBe(200);
    const after = (await res.json()) as TreasurySettingsDto;
    expect(after).toEqual({
      startDate: before.startDate,
      approvalQuorum: 4,
      retentionYears: 7,
      version: before.version + 1,
    });
    expect(await readSettings()).toEqual(after);

    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("treasurySettings.updated");
    expect(audit?.before).toMatchObject({
      approvalQuorum: before.approvalQuorum,
    });
    expect(audit?.after).toMatchObject({
      approvalQuorum: 4,
      retentionYears: 7,
    });
  });

  test("a stale version is a 409", async () => {
    const current = await readSettings();
    const res = await kit.call("PATCH", "/treasury/settings", {
      cookie: adminCookie,
      body: validSettings(current.version - 1 || 99),
    });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe("stale_version");
  });

  test("the quorum and the retention have limits", async () => {
    const { version } = await readSettings();
    for (const overrides of [
      { approvalQuorum: 0 },
      { approvalQuorum: 99 },
      { retentionYears: 4 },
      { startDate: "01/01/2024" },
    ]) {
      const res = await kit.call("PATCH", "/treasury/settings", {
        cookie: adminCookie,
        body: validSettings(version, overrides),
      });
      expect(res.status).toBe(400);
    }
  });

  test("without a saved row the defaults answer, and the first save creates it", async () => {
    await db.treasurySettings.deleteMany({ where: { organizationId } });
    expect(await readSettings()).toEqual({
      startDate: "2024-01-01",
      approvalQuorum: 3,
      retentionYears: 5,
      version: 0,
    });

    const wrongVersion = await kit.call("PATCH", "/treasury/settings", {
      cookie: adminCookie,
      body: validSettings(5),
    });
    expect(wrongVersion.status).toBe(409);

    const created = await kit.call("PATCH", "/treasury/settings", {
      cookie: adminCookie,
      body: validSettings(0, { approvalQuorum: 5 }),
    });
    expect(created.status).toBe(200);
    expect(((await created.json()) as TreasurySettingsDto).version).toBe(1);
  });
});

describe("treasury start date lock", () => {
  test("the start date is fixed once the ledger has entries; the rest still saves", async () => {
    // An account with an opening balance posts the first entry of the ledger.
    const created = await kit.call("POST", "/treasury/accounts", {
      cookie: adminCookie,
      body: {
        kind: "cash",
        name: `Start date lock ${kit.run}`,
        currency: "UYU",
        openingBalance: "10",
      },
    });
    expect(created.status).toBe(201);
    kit.trackAccount(((await created.json()) as { id: string }).id);

    const { version, startDate } = await readSettings();
    const moved = await kit.call("PATCH", "/treasury/settings", {
      cookie: adminCookie,
      body: validSettings(version, { startDate: "2024-05-01" }),
    });
    expect(moved.status).toBe(409);
    expect(((await moved.json()) as { code: string }).code).toBe(
      "start_date_locked",
    );
    expect((await readSettings()).startDate).toBe(startDate);

    const sameDate = await kit.call("PATCH", "/treasury/settings", {
      cookie: adminCookie,
      body: validSettings(version, {
        startDate,
        approvalQuorum: 2,
      }),
    });
    expect(sameDate.status).toBe(200);
    expect(
      ((await sameDate.json()) as TreasurySettingsDto).approvalQuorum,
    ).toBe(2);
  });
});

describe("treasury legal data", () => {
  const legal = {
    legalName: "Iglesia Bautista El Ancla",
    taxId: "21.703.945-0012",
    legalPersonhoodNumber: "1234/56",
    legalAddress: "Av. Luis A. de Herrera 3101, Montevideo",
  };

  test("only settings:edit changes them", async () => {
    const res = await kit.call("PATCH", "/treasury/legal", {
      cookie: accountsEditorCookie,
      body: legal,
    });
    expect(res.status).toBe(403);
  });

  test("saving stores the data (the RUT without separators) and audits it", async () => {
    const res = await kit.call("PATCH", "/treasury/legal", {
      cookie: adminCookie,
      body: legal,
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ...legal, taxId: "217039450012" });

    const read = await kit.call("GET", "/treasury/legal", {
      cookie: readerCookie,
    });
    expect(await read.json()).toEqual({ ...legal, taxId: "217039450012" });

    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("treasuryLegal.updated");
    expect(audit?.entityId).toBe(organizationId);
    expect(audit?.after).toMatchObject({ taxId: "217039450012" });
  });

  test("an empty text clears a field", async () => {
    const res = await kit.call("PATCH", "/treasury/legal", {
      cookie: adminCookie,
      body: { ...legal, legalPersonhoodNumber: "", legalAddress: "  " },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      legalPersonhoodNumber: null,
      legalAddress: null,
    });
  });

  test("a RUT with letters or symbols is refused", async () => {
    const res = await kit.call("PATCH", "/treasury/legal", {
      cookie: adminCookie,
      body: { ...legal, taxId: "21/70*" },
    });
    expect(res.status).toBe(400);
  });
});

describe("treasury currencies", () => {
  const putCurrencies = (enabled: string[], cookie = adminCookie) =>
    kit.call("PUT", "/treasury/currencies", { cookie, body: { enabled } });

  test("the settings screen reads them with settings:view alone", async () => {
    const res = await kit.call("GET", "/treasury/currencies", {
      cookie: settingsReaderCookie,
    });
    expect(res.status).toBe(200);
    const dto = (await res.json()) as TreasuryCurrenciesDto;
    expect(dto.available).toContain("UYU");
    expect(dto.enabled.length).toBeGreaterThan(0);
  });

  test("only settings:edit changes them", async () => {
    const res = await putCurrencies(["UYU"], accountsEditorCookie);
    expect(res.status).toBe(403);
  });

  test("enabling one more is stored in catalog order and audited", async () => {
    const res = await putCurrencies(["EUR", "UYU", "USD"]);
    expect(res.status).toBe(200);
    expect(((await res.json()) as TreasuryCurrenciesDto).enabled).toEqual([
      "UYU",
      "USD",
      "EUR",
    ]);
    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("treasuryCurrencies.updated");
    expect(audit?.after).toMatchObject({ enabled: ["UYU", "USD", "EUR"] });
  });

  test("none, a repeated one or an unknown one is refused", async () => {
    for (const enabled of [[], ["UYU", "UYU"], ["XXX"]]) {
      expect((await putCurrencies(enabled)).status).toBe(400);
    }
  });

  test("a currency with an active account cannot be turned off", async () => {
    await putCurrencies(["UYU", "USD", "EUR"]);
    const account = await db.treasuryAccount.create({
      data: {
        organizationId,
        kind: "CASH",
        currency: "EUR",
        name: `Currency guard ${kit.run}`,
      },
    });
    kit.trackAccount(account.id);

    const refused = await putCurrencies(["UYU", "USD"]);
    expect(refused.status).toBe(409);
    expect(((await refused.json()) as { code: string }).code).toBe(
      "currency_in_use",
    );

    await db.treasuryAccount.update({
      where: { id: account.id },
      data: { archivedAt: new Date() },
    });
    expect((await putCurrencies(["UYU", "USD"])).status).toBe(200);
  });
});
