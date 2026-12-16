import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type FundDto,
  type FundListDto,
  grant,
  PERMISSIONS,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createTreasuryKit } from "../../../test/support/treasuryKit";

const kit = createTreasuryKit();
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";

let treasurer = "";
let movementsReader = "";
let outsider = "";
let adminCookie = "";

beforeAll(async () => {
  treasurer = await kit.cookieFor("funds-treasurer", [
    grant(PERMISSIONS.funds.view),
    grant(PERMISSIONS.funds.create),
    grant(PERMISSIONS.funds.edit),
    grant(PERMISSIONS.funds.delete),
  ]);
  movementsReader = await kit.cookieFor("funds-movements-reader", [
    grant(PERMISSIONS.movements.view),
  ]);
  outsider = await kit.cookieFor("funds-outsider", [
    grant(PERMISSIONS.vouchers.view),
  ]);
  adminCookie = await kit.adminCookie();
});

afterAll(() => kit.cleanup());

async function listFunds(query = "", cookie = treasurer): Promise<FundDto[]> {
  const res = await kit.call("GET", `/treasury/funds${query}`, { cookie });
  expect(res.status).toBe(200);
  return ((await res.json()) as FundListDto).items;
}

/** A ministry made with the fixtures has no fund: the system creates them with the API only. */
async function ministryWithoutFund(
  label: string,
): Promise<{ id: string; name: string }> {
  const id = await kit.fixtures.createMinistry(label);
  const { name } = await db.ministry.findUniqueOrThrow({ where: { id } });
  return { id, name };
}

describe("GET /treasury/funds", () => {
  test("the general fund comes first, for whoever reads funds or movements", async () => {
    for (const cookie of [treasurer, movementsReader]) {
      const funds = await listFunds("", cookie);
      expect(funds[0]).toMatchObject({
        kind: "general",
        name: "Fondo general",
        ministryId: null,
        projectId: null,
      });
      expect(funds.filter((fund) => fund.kind === "general")).toHaveLength(1);
    }
  });

  test("a user with neither permission gets a 403", async () => {
    const res = await kit.call("GET", "/treasury/funds", { cookie: outsider });
    expect(res.status).toBe(403);
  });
});

describe("creating a ministry creates its fund", () => {
  test("POST /content/ministries leaves a ministry fund and audits it in the same request", async () => {
    const name = `Fondo ministerio ${kit.run}`;
    const res = await kit.call("POST", "/content/ministries", {
      cookie: adminCookie,
      body: { name },
    });
    expect(res.status).toBe(201);
    const { id: ministryId } = (await res.json()) as { id: string };
    kit.fixtures.trackMinistry(ministryId);

    const fund = (await listFunds()).find(
      (item) => item.ministryId === ministryId,
    );
    expect(fund).toMatchObject({ kind: "ministry", name, version: 1 });

    const audits = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audits.map((row) => row.action).sort()).toEqual([
      "fund.created",
      "ministry.created",
    ]);
    expect(audits.find((row) => row.action === "fund.created")?.entityId).toBe(
      fund?.id,
    );
  });

  test("a ministry that is deleted takes its empty fund with it", async () => {
    const created = await kit.call("POST", "/content/ministries", {
      cookie: adminCookie,
      body: { name: `Efimero ${kit.run}` },
    });
    const { id: ministryId } = (await created.json()) as { id: string };
    await db.ministry.delete({ where: { id: ministryId } });
    expect(await db.fund.count({ where: { ministryId } })).toBe(0);
  });
});

describe("POST /treasury/funds", () => {
  test("repairs the fund of a ministry that has none, once", async () => {
    const ministry = await ministryWithoutFund("sin-fondo");
    const res = await kit.call("POST", "/treasury/funds", {
      cookie: treasurer,
      body: { kind: "ministry", ministryId: ministry.id },
    });
    expect(res.status).toBe(201);
    const fund = (await res.json()) as FundDto;
    expect(fund).toMatchObject({
      kind: "ministry",
      name: ministry.name,
      ministryId: ministry.id,
    });
    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit).toMatchObject({ action: "fund.created", entityId: fund.id });

    const again = await kit.call("POST", "/treasury/funds", {
      cookie: treasurer,
      body: { kind: "ministry", ministryId: ministry.id },
    });
    expect(again.status).toBe(409);
    expect(((await again.json()) as { code: string }).code).toBe("fund_exists");
  });

  test("an unknown ministry is invalid_ministry", async () => {
    const res = await kit.call("POST", "/treasury/funds", {
      cookie: treasurer,
      body: { kind: "ministry", ministryId: UNKNOWN_ID },
    });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { code: string }).code).toBe(
      "invalid_ministry",
    );
  });

  test("a second general fund is a 409", async () => {
    const res = await kit.call("POST", "/treasury/funds", {
      cookie: treasurer,
      body: { kind: "general" },
    });
    expect(res.status).toBe(409);
  });

  test("there is no manual project fund", async () => {
    const res = await kit.call("POST", "/treasury/funds", {
      cookie: treasurer,
      body: { kind: "project", name: "Proyecto" },
    });
    expect(res.status).toBe(400);
  });
});

describe("PATCH /treasury/funds/:id", () => {
  async function ministryFund(label: string): Promise<FundDto> {
    const ministry = await ministryWithoutFund(label);
    const res = await kit.call("POST", "/treasury/funds", {
      cookie: treasurer,
      body: { kind: "ministry", ministryId: ministry.id },
    });
    return (await res.json()) as FundDto;
  }

  test("renames the fund, bumps the version and audits before and after", async () => {
    const fund = await ministryFund("renombrar");
    const res = await kit.call("PATCH", `/treasury/funds/${fund.id}`, {
      cookie: treasurer,
      body: { name: `Renombrado ${kit.run}`, version: fund.version },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      name: `Renombrado ${kit.run}`,
      version: fund.version + 1,
      ministryId: fund.ministryId,
    });
    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("fund.updated");
    expect(audit?.before).toMatchObject({ name: fund.name });
  });

  test("a stale version or a name in use is a 409; an unknown id a 404", async () => {
    const first = await ministryFund("primero");
    const second = await ministryFund("segundo");
    const stale = await kit.call("PATCH", `/treasury/funds/${first.id}`, {
      cookie: treasurer,
      body: { name: "Otro", version: first.version + 4 },
    });
    expect(stale.status).toBe(409);
    const taken = await kit.call("PATCH", `/treasury/funds/${second.id}`, {
      cookie: treasurer,
      body: { name: first.name.toUpperCase(), version: second.version },
    });
    expect(taken.status).toBe(409);
    expect(((await taken.json()) as { code: string }).code).toBe(
      "fund_name_taken",
    );
    const missing = await kit.call("PATCH", `/treasury/funds/${UNKNOWN_ID}`, {
      cookie: treasurer,
      body: { name: "x", version: 1 },
    });
    expect(missing.status).toBe(404);
  });

  test("the ministry and the kind cannot be sent", async () => {
    const fund = await ministryFund("fijo");
    const res = await kit.call("PATCH", `/treasury/funds/${fund.id}`, {
      cookie: treasurer,
      body: { name: fund.name, kind: "general", version: fund.version },
    });
    expect(res.status).toBe(400);
  });
});

describe("archiving a fund", () => {
  test("a ministry fund can be archived and restored, audited", async () => {
    const ministry = await ministryWithoutFund("archivable");
    const created = (await (
      await kit.call("POST", "/treasury/funds", {
        cookie: treasurer,
        body: { kind: "ministry", ministryId: ministry.id },
      })
    ).json()) as FundDto;

    const archived = await kit.call(
      "POST",
      `/treasury/funds/${created.id}/archive`,
      {
        cookie: treasurer,
        body: { version: created.version },
      },
    );
    expect(archived.status).toBe(200);
    const archivedDto = (await archived.json()) as FundDto;
    expect(archivedDto.archivedAt).not.toBeNull();
    expect((await listFunds()).map((fund) => fund.id)).not.toContain(
      created.id,
    );
    expect(
      (await listFunds("?includeArchived=true")).map((fund) => fund.id),
    ).toContain(created.id);
    const [archiveAudit] = await auditRowsOf({
      requestId: requestIdOf(archived),
    });
    expect(archiveAudit?.action).toBe("fund.archived");

    const restored = await kit.call(
      "POST",
      `/treasury/funds/${created.id}/unarchive`,
      {
        cookie: treasurer,
        body: { version: archivedDto.version },
      },
    );
    expect(restored.status).toBe(200);
    expect(((await restored.json()) as FundDto).archivedAt).toBeNull();
    const [restoreAudit] = await auditRowsOf({
      requestId: requestIdOf(restored),
    });
    expect(restoreAudit?.action).toBe("fund.unarchived");
  });

  test("the general fund cannot be archived", async () => {
    const general = (await listFunds()).find((fund) => fund.kind === "general");
    const res = await kit.call(
      "POST",
      `/treasury/funds/${general?.id}/archive`,
      {
        cookie: treasurer,
        body: { version: general?.version },
      },
    );
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      "general_fund_required",
    );
  });

  test("archiving needs funds:delete", async () => {
    const editor = await kit.cookieFor("funds-no-delete", [
      grant(PERMISSIONS.funds.view),
      grant(PERMISSIONS.funds.edit),
    ]);
    const general = (await listFunds()).find((fund) => fund.kind === "general");
    const res = await kit.call(
      "POST",
      `/treasury/funds/${general?.id}/archive`,
      {
        cookie: editor,
        body: { version: general?.version },
      },
    );
    expect(res.status).toBe(403);
  });
});
