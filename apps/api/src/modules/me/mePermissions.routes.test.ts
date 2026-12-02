import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { MePermissionsDto } from "@ancla/contracts";
import { grant, PERMISSIONS } from "@ancla/contracts";
import { createApiCaller } from "../../../test/support/apiCaller";
import { createFixtures } from "../../../test/support/fixtures";
import { getAuth } from "../../core/auth";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

afterAll(() => fixtures.cleanup());

async function permissionsOf(cookie: string): Promise<MePermissionsDto> {
  const res = await call("GET", "/me/permissions", { cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as MePermissionsDto;
}

describe("GET /api/me/permissions", () => {
  let ministryId = "";
  beforeAll(async () => {
    ministryId = await fixtures.createMinistry("me");
  });

  test("the admin is flagged and needs no rows", async () => {
    const auth = getAuth();
    const cookie = await fixtures.signIn(
      auth,
      await fixtures.passwordUser(auth, "me-admin", ["admin"]),
    );
    const me = await permissionsOf(cookie);
    expect(me.isAdmin).toBe(true);
    expect(me.roles.map((role) => role.name)).toContain("Administrador");
    expect(me.grants).toEqual([]);
  });

  test("merges two roles: the union, with the widest scope per permission", async () => {
    const auth = getAuth();
    const first = await fixtures.createRole("first", {
      grants: [
        grant(PERMISSIONS.requests.view, "own"),
        grant(PERMISSIONS.movements.view),
      ],
      summaryWidgets: ["treasury.balances", "blog.stats"],
    });
    const second = await fixtures.createRole("second", {
      grants: [
        grant(PERMISSIONS.requests.view, "all"),
        grant(PERMISSIONS.budgets.view, "ministry"),
      ],
      summaryWidgets: ["blog.stats"],
    });
    const email = fixtures.uniqueEmail("me-merged");
    await fixtures.invite(email, {
      roleIds: [first, second],
      ministryIds: [ministryId],
    });
    await auth.api.signUpEmail({
      body: { email, password: "correct-horse-battery-staple", name: "Merged" },
    });
    const me = await permissionsOf(await fixtures.signIn(auth, email));

    expect(me.isAdmin).toBe(false);
    expect(me.ministryIds).toEqual([ministryId]);
    expect(me.summaryWidgets.sort()).toEqual([
      "blog.stats",
      "treasury.balances",
    ]);
    expect(me.grants).toHaveLength(3);
    expect(me.grants).toContainEqual(grant(PERMISSIONS.requests.view, "all"));
    expect(me.grants).toContainEqual(grant(PERMISSIONS.movements.view, "all"));
    expect(me.grants).toContainEqual(
      grant(PERMISSIONS.budgets.view, "ministry"),
    );
  });

  test("a user without roles has an empty menu", async () => {
    const auth = getAuth();
    const cookie = await fixtures.signIn(
      auth,
      await fixtures.passwordUser(auth, "me-none"),
    );
    expect(await permissionsOf(cookie)).toMatchObject({
      isAdmin: false,
      roles: [],
      grants: [],
      ministryIds: [],
      summaryWidgets: [],
    });
  });
});

describe("/api/me/summary-layout", () => {
  test("starts empty, keeps what each person saves and rejects unknown items", async () => {
    const auth = getAuth();
    const mine = await fixtures.signIn(
      auth,
      await fixtures.passwordUser(auth, "layout"),
    );
    const other = await fixtures.signIn(
      auth,
      await fixtures.passwordUser(auth, "layout-other"),
    );
    const read = async (cookie: string) =>
      (await call("GET", "/me/summary-layout", { cookie })).json();
    expect(await read(mine)).toEqual({ order: [], locked: [], hidden: [] });

    const layout = {
      order: ["quickActions", "blog.stats"],
      locked: ["blog.stats"],
      hidden: ["sermons.stats"],
    };
    const saved = await call("PUT", "/me/summary-layout", {
      body: layout,
      cookie: mine,
    });
    expect(saved.status).toBe(204);
    expect(await read(mine)).toEqual(layout);
    expect(await read(other)).toEqual({ order: [], locked: [], hidden: [] });

    for (const body of [
      { order: ["nope"], locked: [] },
      { order: ["blog.stats", "blog.stats"], locked: [] },
    ]) {
      expect(
        (await call("PUT", "/me/summary-layout", { body, cookie: mine }))
          .status,
      ).toBe(400);
    }
  });
});
