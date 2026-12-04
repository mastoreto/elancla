import { describe, expect, test } from "bun:test";
import type { MePermissionsDto, RoleDto } from "@ancla/contracts";
import { getChurchRoutePath } from "@/lib/church";
import { applyRolePreview, canOpenPath } from "./rolePreview";

const admin: MePermissionsDto = {
  isAdmin: true,
  roles: [{ id: "admin-id", name: "Administrador" }],
  grants: [],
  ministryIds: [],
  summaryWidgets: [],
  summaryOrder: [],
};

const editor: RoleDto = {
  id: "editor-id",
  key: null,
  name: "Editor",
  description: "",
  persistentSession: true,
  maxSessionSeconds: null,
  memberCount: 0,
  grants: [{ resource: "content.posts", action: "view", scope: "all" }],
  summaryWidgets: ["blog.stats"],
};

describe("applyRolePreview", () => {
  test("gives an admin exactly the previewed role", () => {
    expect(applyRolePreview(admin, editor)).toEqual({
      isAdmin: false,
      roles: [{ id: "editor-id", name: "Editor" }],
      grants: editor.grants,
      ministryIds: [],
      summaryWidgets: ["blog.stats"],
    });
  });

  test("never changes the access of someone who is not an admin", () => {
    const member = { ...admin, isAdmin: false };
    expect(applyRolePreview(member, editor)).toBe(member);
  });

  test("keeps the real access when there is no previewed role", () => {
    expect(applyRolePreview(admin, undefined)).toBe(admin);
  });
});

describe("canOpenPath", () => {
  const preview = applyRolePreview(admin, editor);

  test("follows the route rules on church and internal URLs", () => {
    expect(canOpenPath(preview, getChurchRoutePath("blog"))).toBe(true);
    expect(canOpenPath(preview, getChurchRoutePath("movements"))).toBe(false);
    expect(canOpenPath(preview, "/movements")).toBe(false);
  });

  test("blocks admin-only routes", () => {
    expect(canOpenPath(preview, getChurchRoutePath("settings", "roles", "new"))).toBe(false);
  });
});
