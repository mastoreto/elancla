import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  grant,
  PERMISSIONS,
  type TreasuryCategoryDto,
  type TreasuryCategoryListDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createTreasuryKit } from "../../../test/support/treasuryKit";
import { getAuth } from "../../core/auth";

const kit = createTreasuryKit();
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";

let treasurerId = "";
let treasurer = "";
let movementsReader = "";
let outsider = "";
let originalExpenseOrder: string[] = [];

beforeAll(async () => {
  const auth = getAuth();
  const email = await kit.fixtures.passwordUser(auth, "categories-treasurer", [
    grant(PERMISSIONS.categories.view),
    grant(PERMISSIONS.categories.create),
    grant(PERMISSIONS.categories.edit),
    grant(PERMISSIONS.categories.delete),
  ]);
  treasurerId = (await db.user.findUniqueOrThrow({ where: { email } })).id;
  treasurer = await kit.fixtures.signIn(auth, email);
  movementsReader = await kit.cookieFor("categories-movements-reader", [
    grant(PERMISSIONS.movements.view),
  ]);
  outsider = await kit.cookieFor("categories-outsider", [
    grant(PERMISSIONS.vouchers.view),
  ]);
  originalExpenseOrder = (await activeIds("expense")).slice();
});

afterAll(async () => {
  // The reorder test moves seeded rows; put them back in the order they had.
  for (const [position, id] of originalExpenseOrder.entries()) {
    await db.treasuryCategory.updateMany({
      where: { id },
      data: { sortOrder: position },
    });
  }
  await kit.cleanup();
});

async function list(
  query = "",
  cookie = treasurer,
): Promise<TreasuryCategoryDto[]> {
  const res = await kit.call("GET", `/treasury/categories${query}`, { cookie });
  expect(res.status).toBe(200);
  return ((await res.json()) as TreasuryCategoryListDto).items;
}

async function activeIds(type: "income" | "expense"): Promise<string[]> {
  return (await list())
    .filter((category) => category.type === type)
    .map((category) => category.id);
}

async function createCategory(
  body: Record<string, unknown>,
  cookie = treasurer,
): Promise<Response> {
  const res = await kit.call("POST", "/treasury/categories", { cookie, body });
  if (res.status === 201) {
    kit.trackCategory(((await res.clone().json()) as { id: string }).id);
  }
  return res;
}

const name = (label: string) => `${label} ${kit.run}`;

describe("POST /treasury/categories", () => {
  test("creates a category last of its type, remembers who and audits it", async () => {
    const before = await list();
    const lastIncome = Math.max(
      ...before.filter((c) => c.type === "income").map((c) => c.sortOrder),
    );
    const res = await createCategory({
      type: "income",
      name: name("Rifa"),
      code: " 4.10 ",
    });
    expect(res.status).toBe(201);
    const created = (await res.json()) as TreasuryCategoryDto;
    expect(created).toMatchObject({
      type: "income",
      name: name("Rifa"),
      code: "4.10",
      sortOrder: lastIncome + 1,
      version: 1,
      archivedAt: null,
    });
    const row = await db.treasuryCategory.findUniqueOrThrow({
      where: { id: created.id },
    });
    expect(row.createdById).toBe(treasurerId);
    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit).toMatchObject({
      action: "treasuryCategory.created",
      entityId: created.id,
    });
  });

  test("the same name in the other type is allowed; within the type a 409", async () => {
    expect(
      (await createCategory({ type: "income", name: name("Comun") })).status,
    ).toBe(201);
    expect(
      (await createCategory({ type: "expense", name: name("Comun") })).status,
    ).toBe(201);
    const duplicate = await createCategory({
      type: "income",
      name: name("COMUN"),
    });
    expect(duplicate.status).toBe(409);
    expect(((await duplicate.json()) as { code: string }).code).toBe(
      "category_name_taken",
    );
  });

  test("a blank name or an unknown type is refused", async () => {
    expect((await createCategory({ type: "income", name: "  " })).status).toBe(
      400,
    );
    expect(
      (await createCategory({ type: "other", name: name("x") })).status,
    ).toBe(400);
  });

  test("needs categories:create", async () => {
    const editor = await kit.cookieFor("categories-edit-only", [
      grant(PERMISSIONS.categories.edit),
    ]);
    expect(
      (await createCategory({ type: "income", name: name("Denegada") }, editor))
        .status,
    ).toBe(403);
  });
});

describe("GET /treasury/categories", () => {
  test("lists income first, then expense, for whoever reads categories or movements", async () => {
    for (const cookie of [treasurer, movementsReader]) {
      const items = await list("", cookie);
      const types = items.map((item) => item.type);
      expect(types.indexOf("expense")).toBeGreaterThan(
        types.lastIndexOf("income"),
      );
    }
  });

  test("a user with neither permission gets a 403", async () => {
    const res = await kit.call("GET", "/treasury/categories", {
      cookie: outsider,
    });
    expect(res.status).toBe(403);
  });
});

describe("PATCH /treasury/categories/:id", () => {
  async function makeCategory(label: string): Promise<TreasuryCategoryDto> {
    return (await (
      await createCategory({ type: "expense", name: name(label) })
    ).json()) as TreasuryCategoryDto;
  }

  test("renames, sets the code, bumps the version and audits before and after", async () => {
    const category = await makeCategory("Viaticos");
    const res = await kit.call("PATCH", `/treasury/categories/${category.id}`, {
      cookie: treasurer,
      body: { name: name("Viáticos"), code: "5.20", version: category.version },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      name: name("Viáticos"),
      code: "5.20",
      type: "expense",
      version: category.version + 1,
    });
    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("treasuryCategory.updated");
    expect(audit?.before).toMatchObject({ name: name("Viaticos") });
  });

  test("the type cannot be sent; a stale version or a name in use is a 409", async () => {
    const first = await makeCategory("Uno");
    const second = await makeCategory("Dos");
    const withType = await kit.call(
      "PATCH",
      `/treasury/categories/${first.id}`,
      {
        cookie: treasurer,
        body: { name: first.name, type: "income", version: first.version },
      },
    );
    expect(withType.status).toBe(400);
    const stale = await kit.call("PATCH", `/treasury/categories/${first.id}`, {
      cookie: treasurer,
      body: { name: name("Otro"), version: first.version + 2 },
    });
    expect(stale.status).toBe(409);
    expect(((await stale.json()) as { code: string }).code).toBe(
      "stale_version",
    );
    const taken = await kit.call("PATCH", `/treasury/categories/${second.id}`, {
      cookie: treasurer,
      body: { name: first.name, version: second.version },
    });
    expect(taken.status).toBe(409);
    expect(((await taken.json()) as { code: string }).code).toBe(
      "category_name_taken",
    );
  });

  test("an unknown id is a 404", async () => {
    const res = await kit.call("PATCH", `/treasury/categories/${UNKNOWN_ID}`, {
      cookie: treasurer,
      body: { name: "x", version: 1 },
    });
    expect(res.status).toBe(404);
  });
});

describe("archiving a category", () => {
  test("archive leaves the selectors, unarchive brings it back, both audited", async () => {
    const category = (await (
      await createCategory({ type: "income", name: name("Archivable") })
    ).json()) as TreasuryCategoryDto;

    const archived = await kit.call(
      "POST",
      `/treasury/categories/${category.id}/archive`,
      { cookie: treasurer, body: { version: category.version } },
    );
    expect(archived.status).toBe(200);
    const archivedDto = (await archived.json()) as TreasuryCategoryDto;
    expect(archivedDto.archivedAt).not.toBeNull();
    const [archiveAudit] = await auditRowsOf({
      requestId: requestIdOf(archived),
    });
    expect(archiveAudit?.action).toBe("treasuryCategory.archived");
    expect((await list()).map((item) => item.id)).not.toContain(category.id);
    expect(
      (await list("?includeArchived=true")).map((item) => item.id),
    ).toContain(category.id);

    const restored = await kit.call(
      "POST",
      `/treasury/categories/${category.id}/unarchive`,
      { cookie: treasurer, body: { version: archivedDto.version } },
    );
    expect(restored.status).toBe(200);
    expect(
      ((await restored.json()) as TreasuryCategoryDto).archivedAt,
    ).toBeNull();
    const [restoreAudit] = await auditRowsOf({
      requestId: requestIdOf(restored),
    });
    expect(restoreAudit?.action).toBe("treasuryCategory.unarchived");
  });

  test("archiving needs categories:delete and a current version", async () => {
    const category = (await (
      await createCategory({ type: "income", name: name("Protegida") })
    ).json()) as TreasuryCategoryDto;
    const editor = await kit.cookieFor("categories-no-delete", [
      grant(PERMISSIONS.categories.view),
      grant(PERMISSIONS.categories.edit),
    ]);
    const denied = await kit.call(
      "POST",
      `/treasury/categories/${category.id}/archive`,
      { cookie: editor, body: { version: category.version } },
    );
    expect(denied.status).toBe(403);
    const stale = await kit.call(
      "POST",
      `/treasury/categories/${category.id}/archive`,
      { cookie: treasurer, body: { version: category.version + 7 } },
    );
    expect(stale.status).toBe(409);
  });
});

describe("PUT /treasury/categories/order", () => {
  test("saves the order of the active categories of a type, audited", async () => {
    const ids = await activeIds("expense");
    const reversed = [...ids].reverse();
    const res = await kit.call("PUT", "/treasury/categories/order", {
      cookie: treasurer,
      body: { type: "expense", ids: reversed },
    });
    expect(res.status).toBe(200);
    const items = ((await res.json()) as TreasuryCategoryListDto).items;
    expect(items.map((item) => item.id)).toEqual(reversed);
    expect(items.map((item) => item.sortOrder)).toEqual(
      reversed.map((_, position) => position),
    );
    expect(await activeIds("expense")).toEqual(reversed);

    const [audit] = await auditRowsOf({ requestId: requestIdOf(res) });
    expect(audit?.action).toBe("treasuryCategory.reordered");
    expect(audit?.after).toMatchObject({ type: "expense", ids: reversed });
  });

  test("a list that misses, repeats or adds a category is invalid_order", async () => {
    const ids = await activeIds("expense");
    const income = await activeIds("income");
    for (const bad of [
      ids.slice(1),
      [...ids, ids[0] as string],
      [...ids.slice(1), income[0] as string],
    ]) {
      const res = await kit.call("PUT", "/treasury/categories/order", {
        cookie: treasurer,
        body: { type: "expense", ids: bad },
      });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { code: string }).code).toBe(
        "invalid_order",
      );
    }
  });

  test("needs categories:edit", async () => {
    const reader = await kit.cookieFor("categories-reader-only", [
      grant(PERMISSIONS.categories.view),
    ]);
    const res = await kit.call("PUT", "/treasury/categories/order", {
      cookie: reader,
      body: { type: "expense", ids: await activeIds("expense") },
    });
    expect(res.status).toBe(403);
  });
});
