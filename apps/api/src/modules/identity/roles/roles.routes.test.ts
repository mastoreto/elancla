import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { RoleDto } from "@ancla/contracts";
import { grant, PERMISSIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../../test/support/apiCaller";
import { createFixtures } from "../../../../test/support/fixtures";
import { getAuth } from "../../../core/auth";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const createdRoleIds: string[] = [];

let adminCookie = "";

afterAll(async () => {
  await db.role.deleteMany({ where: { id: { in: createdRoleIds } } });
  await fixtures.cleanup();
});

beforeAll(async () => {
  const auth = getAuth();
  adminCookie = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "roles-admin", ["admin"]),
  );
});

const uniqueName = (label: string) => `Test ${label} ${crypto.randomUUID()}`;

async function createRole(body: unknown, cookie = adminCookie) {
  const res = await call("POST", "/roles", { body, cookie });
  if (res.status === 201) {
    createdRoleIds.push(((await res.clone().json()) as RoleDto).id);
  }
  return res;
}

describe("roles CRUD", () => {
  test("creates a role with a per-cell scope and returns the grid", async () => {
    const res = await createRole({
      name: uniqueName("create"),
      description: "Cells with their own scope",
      persistentSession: false,
      maxSessionSeconds: 3600,
      grants: [
        grant(PERMISSIONS.requests.view, "ministry"),
        grant(PERMISSIONS.requests.create, "own"),
        grant(PERMISSIONS.movements.view, "all"),
      ],
    });
    expect(res.status).toBe(201);
    const role = (await res.json()) as RoleDto;
    expect(role).toMatchObject({
      key: null,
      persistentSession: false,
      maxSessionSeconds: 3600,
      memberCount: 0,
    });
    expect(role.grants).toHaveLength(3);
    expect(role.grants).toContainEqual(
      grant(PERMISSIONS.requests.create, "own"),
    );

    const listed = (await (
      await call("GET", "/roles", { cookie: adminCookie })
    ).json()) as RoleDto[];
    expect(listed.some((item) => item.id === role.id)).toBe(true);
    const single = await call("GET", `/roles/${role.id}`, {
      cookie: adminCookie,
    });
    expect(((await single.json()) as RoleDto).id).toBe(role.id);
  });

  test("rejects a grid the catalog does not support with a 400", async () => {
    for (const bad of [
      grant(PERMISSIONS.users.view, "own"),
      // Settings has no approve action: only a hand-built grant can say so.
      { ...grant(PERMISSIONS.settings.view, "all"), action: "approve" },
      { resource: "nope", action: "view", scope: "all" },
    ]) {
      const res = await createRole({ name: uniqueName("bad"), grants: [bad] });
      expect(res.status).toBe(400);
    }
    const duplicated = await createRole({
      name: uniqueName("dup-grant"),
      grants: [
        grant(PERMISSIONS.movements.view),
        grant(PERMISSIONS.movements.view),
      ],
    });
    expect(duplicated.status).toBe(400);
  });

  test("stores the summary cards and rejects unknown or repeated ones", async () => {
    const body = {
      name: uniqueName("cards"),
      grants: [grant(PERMISSIONS.blogPosts.view)],
    };
    const res = await createRole({ ...body, summaryWidgets: ["blog.stats"] });
    expect(res.status).toBe(201);
    expect(((await res.json()) as RoleDto).summaryWidgets).toEqual([
      "blog.stats",
    ]);

    for (const summaryWidgets of [["nope"], ["blog.stats", "blog.stats"]]) {
      const bad = await createRole({
        ...body,
        name: uniqueName("bad"),
        summaryWidgets,
      });
      expect(bad.status).toBe(400);
    }
  });

  test("the summary of the admin role can be chosen, without touching anything else", async () => {
    // Through the API: other organizations of the test database have an admin role too.
    const listed = (await (
      await call("GET", "/roles", { cookie: adminCookie })
    ).json()) as RoleDto[];
    const admin = listed.find((role) => role.key === "admin");
    if (!admin) throw new Error("The admin role is not seeded");
    const res = await call("PUT", `/roles/${admin.id}/summary`, {
      body: {
        summaryWidgets: ["blog.stats"],
        summaryOrder: ["blog.stats", "quickActions"],
      },
      cookie: adminCookie,
    });
    const body = (await res.json()) as RoleDto;
    await db.role.update({
      where: { id: admin.id },
      data: {
        summaryWidgets: admin.summaryWidgets,
        summaryOrder: admin.summaryOrder,
      },
    });

    expect(res.status).toBe(200);
    expect(body).toMatchObject({
      key: "admin",
      name: admin.name,
      summaryWidgets: ["blog.stats"],
      summaryOrder: ["blog.stats", "quickActions"],
    });
  });

  test("a repeated name is a 409", async () => {
    const name = uniqueName("same-name");
    expect((await createRole({ name, grants: [] })).status).toBe(201);
    expect((await createRole({ name, grants: [] })).status).toBe(409);
  });

  test("PATCH replaces the name, session policy and the whole grid", async () => {
    const created = (await (
      await createRole({
        name: uniqueName("patch"),
        grants: [
          grant(PERMISSIONS.movements.view),
          grant(PERMISSIONS.reports.view),
        ],
      })
    ).json()) as RoleDto;

    const res = await call("PATCH", `/roles/${created.id}`, {
      cookie: adminCookie,
      body: {
        name: `${created.name} v2`,
        persistentSession: false,
        maxSessionSeconds: 600,
        grants: [grant(PERMISSIONS.budgets.view, "ministry")],
      },
    });
    expect(res.status).toBe(200);
    const updated = (await res.json()) as RoleDto;
    expect(updated.name).toBe(`${created.name} v2`);
    expect(updated.grants).toEqual([
      grant(PERMISSIONS.budgets.view, "ministry"),
    ]);
    expect(updated.maxSessionSeconds).toBe(600);
  });

  test("a role with members cannot be deleted; an empty custom one can", async () => {
    const created = (await (
      await createRole({ name: uniqueName("delete"), grants: [] })
    ).json()) as RoleDto;
    const auth = getAuth();
    const member = await fixtures.passwordUser(auth, "member");
    const memberRow = await db.user.findUniqueOrThrow({
      where: { email: member },
    });
    await db.userRole.create({
      data: { userId: memberRow.id, roleId: created.id },
    });

    const blocked = await call("DELETE", `/roles/${created.id}`, {
      cookie: adminCookie,
    });
    expect(blocked.status).toBe(409);

    await db.userRole.deleteMany({ where: { roleId: created.id } });
    const deleted = await call("DELETE", `/roles/${created.id}`, {
      cookie: adminCookie,
    });
    expect(deleted.status).toBe(204);
    const gone = await call("GET", `/roles/${created.id}`, {
      cookie: adminCookie,
    });
    expect(gone.status).toBe(404);
  });
});

describe("role protections", () => {
  test("the admin role can be neither edited nor deleted", async () => {
    const adminRoleId = await fixtures.roleIdByKey("admin");
    const patch = await call("PATCH", `/roles/${adminRoleId}`, {
      cookie: adminCookie,
      body: { name: "Hacked", grants: [] },
    });
    expect(patch.status).toBe(403);
    const del = await call("DELETE", `/roles/${adminRoleId}`, {
      cookie: adminCookie,
    });
    expect(del.status).toBe(403);
  });

  test("seeded roles are not deletable", async () => {
    const leaderId = await fixtures.roleIdByKey("leader");
    const res = await call("DELETE", `/roles/${leaderId}`, {
      cookie: adminCookie,
    });
    expect(res.status).toBe(409);
  });

  test("nobody edits a role they hold (no self-elevation through the grid)", async () => {
    const auth = getAuth();
    const ownRoleId = await fixtures.createRole("own", {
      grants: [grant(PERMISSIONS.roles.edit)],
    });
    const email = fixtures.uniqueEmail("holder");
    await fixtures.invite(email, { roleIds: [ownRoleId] });
    await auth.api.signUpEmail({
      body: { email, password: "correct-horse-battery-staple", name: "H" },
    });
    const cookie = await fixtures.signIn(auth, email);

    const own = await call("PATCH", `/roles/${ownRoleId}`, {
      cookie,
      body: {
        name: "Elevated",
        grants: [grant(PERMISSIONS.roles.edit), grant(PERMISSIONS.users.edit)],
      },
    });
    expect(own.status).toBe(403);
    const stillTheSame = await db.rolePermission.count({
      where: { roleId: ownRoleId },
    });
    expect(stillTheSame).toBe(1);
  });

  test("even an admin cannot edit a custom role they hold", async () => {
    const auth = getAuth();
    const heldRoleId = await fixtures.createRole("admin-held");
    const email = fixtures.uniqueEmail("admin-holder");
    await fixtures.invite(email, {
      roleIds: [await fixtures.roleIdByKey("admin"), heldRoleId],
    });
    await auth.api.signUpEmail({
      body: { email, password: "correct-horse-battery-staple", name: "AH" },
    });
    const cookie = await fixtures.signIn(auth, email);
    const res = await call("PATCH", `/roles/${heldRoleId}`, {
      cookie,
      body: { name: "Renamed", grants: [] },
    });
    expect(res.status).toBe(403);
  });

  test("managing roles is admin-only, even with every roles:* permission", async () => {
    const auth = getAuth();
    const cookie = await fixtures.signIn(
      auth,
      await fixtures.passwordUser(auth, "roles-manager", [
        grant(PERMISSIONS.roles.view),
        grant(PERMISSIONS.roles.create),
        grant(PERMISSIONS.roles.edit),
        grant(PERMISSIONS.roles.delete),
      ]),
    );
    const other = (await (
      await createRole({ name: uniqueName("other"), grants: [] })
    ).json()) as RoleDto;
    const body = { name: uniqueName("by-manager"), grants: [] };
    expect((await call("POST", "/roles", { cookie, body })).status).toBe(403);
    expect(
      (await call("PATCH", `/roles/${other.id}`, { cookie, body })).status,
    ).toBe(403);
    expect(
      (await call("DELETE", `/roles/${other.id}`, { cookie })).status,
    ).toBe(403);
    // Reading stays allowed.
    expect((await call("GET", "/roles", { cookie })).status).toBe(200);
  });
});
