import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  grant,
  PERMISSIONS,
  type PurgeRetentionResultDto,
  type TreasurySettingsDto,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import { createTreasuryKit } from "../../../test/support/treasuryKit";
import { todayInTimeZone } from "./domain";

const kit = createTreasuryKit();
let world: MovementWorld;
let purger: string;
let organizationId: string;
let timezone: string;
const mediaFileIds: string[] = [];

beforeAll(async () => {
  world = await createMovementWorld(kit);
  purger = await kit.cookieFor("retention-purger", [
    grant(PERMISSIONS.treasuryRetention.purge),
  ]);
  organizationId = await kit.organizationId();
  timezone = (
    await db.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { timezone: true },
    })
  ).timezone;
});

afterAll(async () => {
  await kit.cleanup();
  await db.mediaFile.deleteMany({ where: { id: { in: mediaFileIds } } });
});

const purge = (body: Record<string, unknown>, cookie = purger) =>
  kit.call("POST", "/treasury/retention/purge", { cookie, body });

const REASON = "Vencieron los cinco años de conservación";
/** Old enough for any retention setting, and before the 2024 start date. */
const OLD_DAY = "2012-05-10";
const PURGE_BEFORE = "2013-01-01";

let sequence = 0;
async function insertOld(
  accountId: string,
  overrides: Partial<Prisma.MovementUncheckedCreateInput> = {},
) {
  sequence += 1;
  return db.movement.create({
    data: {
      organizationId,
      code: `MOV-2012-${kit.run}-${sequence}`,
      kind: "INCOME",
      direction: "IN",
      status: "POSTED",
      operationDate: new Date(`${OLD_DAY}T00:00:00.000Z`),
      accountId,
      fundId: world.generalFund.id,
      categoryId: world.incomeCategory.id,
      currency: "UYU",
      amount: "100",
      concept: "Ofrenda antigua",
      ...overrides,
    },
  });
}

const exists = async (id: string): Promise<boolean> =>
  (await db.movement.count({ where: { id } })) === 1;

describe("POST /treasury/retention/purge", () => {
  test("refuses a day inside the retention period and erases nothing", async () => {
    const account = await world.newAccount();
    const recent = await insertOld(account.id, {
      operationDate: new Date("2023-01-10T00:00:00.000Z"),
    });
    const today = todayInTimeZone(timezone);
    const fourYearsAgo = `${Number(today.slice(0, 4)) - 4}${today.slice(4)}`;

    for (const before of [today, fourYearsAgo]) {
      const res = await purge({ before, reason: REASON });
      expect(res.status).toBe(409);
      expect(((await res.json()) as { code: string }).code).toBe(
        "retention_not_elapsed",
      );
    }
    expect(await exists(recent.id)).toBe(true);
  });

  test("the setting decides: more years of retention move the limit back", async () => {
    const settings = (await (
      await kit.call("GET", "/treasury/settings", { cookie: world.admin })
    ).json()) as TreasurySettingsDto;
    const set = (retentionYears: number) =>
      kit.call("PATCH", "/treasury/settings", {
        cookie: world.admin,
        body: { ...settings, retentionYears },
      });
    const today = todayInTimeZone(timezone);
    const sixYearsAgo = `${Number(today.slice(0, 4)) - 6}${today.slice(4, 8)}01`;
    try {
      expect((await set(10)).status).toBe(200);
      const refused = await purge({ before: sixYearsAgo, reason: REASON });
      expect(refused.status).toBe(409);
    } finally {
      const current = (await (
        await kit.call("GET", "/treasury/settings", { cookie: world.admin })
      ).json()) as TreasurySettingsDto;
      await kit.call("PATCH", "/treasury/settings", {
        cookie: world.admin,
        body: { ...current, retentionYears: settings.retentionYears },
      });
    }
  });

  test("erases what is older with its revisions, votes and files, keeps the rest and audits what went", async () => {
    const account = await world.newAccount();
    const plain = await insertOld(account.id, { amount: "250" });
    const withFile = await insertOld(account.id, { amount: "10" });
    const file = await db.mediaFile.create({
      data: {
        organizationId,
        purpose: "voucherDocument",
        status: "ready",
        key: `${organizationId}/retention-${kit.run}`,
        contentType: "application/pdf",
        size: 10,
        originalName: "factura.pdf",
      },
    });
    mediaFileIds.push(file.id);
    await db.movementAttachment.create({
      data: { movementId: withFile.id, mediaFileId: file.id },
    });
    await db.movementRevision.create({
      data: {
        movementId: withFile.id,
        version: 1,
        snapshot: {},
        reason: "Antes",
      },
    });

    // A cancelled pair, both old: goes together.
    const cancelled = await insertOld(account.id, { amount: "40" });
    const counter = await insertOld(account.id, {
      amount: "40",
      direction: "OUT",
      voidsMovementId: cancelled.id,
    });

    // An old entry whose counter-entry is recent: both stay.
    const keptOriginal = await insertOld(account.id, { amount: "60" });
    const recentCounter = await insertOld(account.id, {
      amount: "60",
      direction: "OUT",
      voidsMovementId: keptOriginal.id,
      operationDate: new Date("2025-02-01T00:00:00.000Z"),
    });

    // An old pending expense still waits for the board.
    const pending = await insertOld(account.id, {
      kind: "EXPENSE",
      direction: "OUT",
      status: "PENDING_APPROVAL",
      counterpartyName: "Proveedor",
      categoryId: world.expenseCategory.id,
    });
    const recent = await insertOld(account.id, {
      operationDate: new Date("2024-03-01T00:00:00.000Z"),
    });

    const balanceNow = await world.balanceOf(account.id);
    const balanceAtCutoff = await world.balanceOf(account.id, PURGE_BEFORE);

    const res = await purge({ before: PURGE_BEFORE, reason: REASON });
    expect(res.status).toBe(200);
    expect((await res.json()) as PurgeRetentionResultDto).toEqual({
      before: PURGE_BEFORE,
      deletedMovements: 4,
      deletedFiles: 1,
      keptMovements: 2,
    });

    for (const gone of [plain, withFile, cancelled, counter]) {
      expect(await exists(gone.id)).toBe(false);
    }
    for (const stays of [keptOriginal, recentCounter, pending, recent]) {
      expect(await exists(stays.id)).toBe(true);
    }
    expect(await db.mediaFile.count({ where: { id: file.id } })).toBe(0);
    expect(
      await db.movementRevision.count({ where: { movementId: withFile.id } }),
    ).toBe(0);

    // The balances do not move: what left is carried forward on the cutoff day.
    expect(await world.balanceOf(account.id)).toBe(balanceNow);
    expect(await world.balanceOf(account.id, PURGE_BEFORE)).toBe(
      balanceAtCutoff,
    );
    const carried = await db.movement.findMany({
      where: { accountId: account.id, kind: "OPENING_BALANCE" },
    });
    expect(carried).toHaveLength(1);
    expect(carried[0]).toMatchObject({
      direction: "IN",
      status: "POSTED",
      fundId: world.generalFund.id,
    });
    expect(carried[0]?.amount.toFixed(4)).toBe("260.0000");
    expect(carried[0]?.operationDate.toISOString().slice(0, 10)).toBe(
      PURGE_BEFORE,
    );

    const rows = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(rows.map((row) => row.action).sort()).toEqual([
      "movement.created",
      "treasuryRetention.purged",
    ]);
    const purgeRow = rows.filter(
      (row) => row.action === "treasuryRetention.purged",
    );
    expect(purgeRow).toHaveLength(1);
    expect(purgeRow[0]).toMatchObject({
      action: "treasuryRetention.purged",
      reason: REASON,
    });
    const metadata = purgeRow[0]?.metadata as {
      carriedForward: string[];
      deletedMovements: number;
      movements: { code: string; amount: string }[];
      balanceImpact: { accountId: string; currency: string; net: string }[];
    };
    expect(metadata.deletedMovements).toBe(4);
    expect(metadata.movements.map((movement) => movement.code).sort()).toEqual(
      [plain, withFile, cancelled, counter].map((row) => row.code).sort(),
    );
    // 250 + 10 came in; the cancelled pair nets to zero.
    expect(
      metadata.balanceImpact.find((entry) => entry.accountId === account.id)
        ?.net,
    ).toBe("260.0000");
    expect(metadata.carriedForward).toEqual([carried[0]?.code]);
  });

  test("a second purge finds nothing left and says so", async () => {
    const res = await purge({ before: PURGE_BEFORE, reason: REASON });
    expect(res.status).toBe(200);
    const body = (await res.json()) as PurgeRetentionResultDto;
    expect(body.deletedMovements).toBe(0);
    expect(body.deletedFiles).toBe(0);
  });

  test("only treasury.retention:purge reaches it: not even the treasurer, and a reason is required", async () => {
    expect(
      (await purge({ before: PURGE_BEFORE, reason: REASON }, world.treasurer))
        .status,
    ).toBe(403);
    expect((await purge({ before: PURGE_BEFORE }, purger)).status).toBe(400);
  });
});
