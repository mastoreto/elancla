import { describe, expect, test } from "bun:test";
import {
  PERMISSIONS,
  type Permission,
  toPermission,
} from "../permissionCatalog";
import { permissionGrantsSchema } from "../permissionGrant";
import { SYSTEM_ROLE_PRESETS } from "./systemRolePresets";

describe("system role presets", () => {
  test("ships the eight non-admin roles with unique keys", () => {
    const keys = SYSTEM_ROLE_PRESETS.map((preset) => preset.key);
    expect(keys).toHaveLength(8);
    expect(new Set(keys).size).toBe(8);
    expect(keys).not.toContain("admin");
  });

  test("every preset grid is valid against the catalog", () => {
    for (const preset of SYSTEM_ROLE_PRESETS) {
      const parsed = permissionGrantsSchema.safeParse(preset.grants);
      expect({ key: preset.key, ok: parsed.success }).toEqual({
        key: preset.key,
        ok: true,
      });
    }
  });

  test("the leader acts on the ministry, never on everything", () => {
    const leader = SYSTEM_ROLE_PRESETS.find((p) => p.key === "leader");
    expect(leader?.grants.every((grant) => grant.scope === "ministry")).toBe(
      true,
    );
  });
});

describe("editorial presets", () => {
  test("the content editor publishes posts and ministry profiles", () => {
    const editor = SYSTEM_ROLE_PRESETS.find((p) => p.key === "content-editor");
    const publishers = editor?.grants
      .filter((g) => g.action === "publish")
      .map((g) => g.resource);
    expect(publishers).toContain("content.posts");
    expect(publishers).toContain("ministries.profile");
  });

  test("the leader cannot publish", () => {
    const leader = SYSTEM_ROLE_PRESETS.find((p) => p.key === "leader");
    expect(leader?.grants.some((g) => g.action === "publish")).toBe(false);
  });
});

describe("sermons and podcasts presets", () => {
  test("only the content editor manages sermons and podcasts", () => {
    for (const resource of ["content.sermons", "content.podcasts"]) {
      const holders = SYSTEM_ROLE_PRESETS.filter((preset) =>
        preset.grants.some((g) => g.resource === resource),
      ).map((preset) => preset.key);
      expect(holders).toEqual(["content-editor"]);
    }
    const editor = SYSTEM_ROLE_PRESETS.find((p) => p.key === "content-editor");
    const publishers = editor?.grants
      .filter((g) => g.action === "publish")
      .map((g) => g.resource);
    expect(publishers).toContain("content.sermons");
    expect(publishers).toContain("content.podcasts");
  });
});

describe("announcements preset", () => {
  test("only the content editor manages announcements, and publishes them", () => {
    const holders = SYSTEM_ROLE_PRESETS.filter((preset) =>
      preset.grants.some((g) => g.resource === "content.announcements"),
    ).map((preset) => preset.key);
    expect(holders).toEqual(["content-editor"]);
    const editor = SYSTEM_ROLE_PRESETS.find((p) => p.key === "content-editor");
    expect(
      editor?.grants.some(
        (g) => g.resource === "content.announcements" && g.action === "publish",
      ),
    ).toBe(true);
  });
});

describe("institutional site presets", () => {
  test("the content editor manages settings, people, visit and pages", () => {
    const editor = SYSTEM_ROLE_PRESETS.find((p) => p.key === "content-editor");
    const resources = new Set(editor?.grants.map((g) => g.resource));
    for (const resource of [
      "site",
      "content.people",
      "content.visit",
      "content.pages",
    ]) {
      expect(resources).toContain(resource);
    }
  });

  test("only the content editor and the admin reach the site settings", () => {
    const holders = SYSTEM_ROLE_PRESETS.filter((preset) =>
      preset.grants.some((g) => g.resource === "site"),
    ).map((preset) => preset.key);
    expect(holders).toEqual(["content-editor"]);
  });

  test("the leader edits the profile of their ministry but neither creates, deletes nor publishes it", () => {
    const profile = (action: string) =>
      SYSTEM_ROLE_PRESETS.find((p) => p.key === "leader")?.grants.find(
        (g) => g.resource === "ministries.profile" && g.action === action,
      )?.scope;
    expect(profile("view")).toBe("ministry");
    expect(profile("edit")).toBe("ministry");
    for (const action of ["create", "delete", "publish"]) {
      expect(profile(action)).toBeUndefined();
    }
  });

  test("the content editor publishes ministry profiles on every ministry", () => {
    const grants = SYSTEM_ROLE_PRESETS.find(
      (p) => p.key === "content-editor",
    )?.grants.filter((g) => g.resource === "ministries.profile");
    expect(
      Object.fromEntries((grants ?? []).map((g) => [g.action, g.scope])),
    ).toMatchObject({ view: "all", edit: "all", publish: "all" });
  });
});

describe("treasury presets (D-69)", () => {
  const permissionsOf = (key: string): Permission[] =>
    (
      SYSTEM_ROLE_PRESETS.find((preset) => preset.key === key)?.grants ?? []
    ).map((g) => toPermission(g.resource, g.action));

  test("the treasurer sets up the treasury, registers and voids movements, and closes months", () => {
    const treasurer = permissionsOf("treasurer");
    for (const permission of [
      ...Object.values(PERMISSIONS.accounts),
      ...Object.values(PERMISSIONS.funds),
      ...Object.values(PERMISSIONS.categories),
      PERMISSIONS.movements.view,
      PERMISSIONS.movements.create,
      PERMISSIONS.movements.edit,
      PERMISSIONS.movements.void,
      PERMISSIONS.periods.close,
    ]) {
      expect(treasurer).toContain(permission);
    }
  });

  test("the treasurer prints and downloads reports (D-17)", () => {
    expect(permissionsOf("treasurer")).toContain(PERMISSIONS.reports.export);
  });

  test("the board and the office cannot print reports by default", () => {
    for (const key of ["board", "office", "leader"]) {
      expect(permissionsOf(key)).not.toContain(PERMISSIONS.reports.export);
    }
  });

  test("the treasurer does not vote, reopen months or close the year", () => {
    const treasurer = permissionsOf("treasurer");
    expect(treasurer).not.toContain(PERMISSIONS.movements.approve);
    expect(treasurer).not.toContain(PERMISSIONS.periods.reopen);
    expect(treasurer).not.toContain(PERMISSIONS.periods.closeYear);
  });

  test("the board votes on expenses, reopens months and closes the year", () => {
    const board = permissionsOf("board");
    expect(board).toContain(PERMISSIONS.movements.approve);
    expect(board).toContain(PERMISSIONS.periods.reopen);
    expect(board).toContain(PERMISSIONS.periods.closeYear);
    expect(board).not.toContain(PERMISSIONS.movements.create);
    expect(board).not.toContain(PERMISSIONS.periods.close);
  });

  test("the auditor only reads and prints reports, confidential notes included", () => {
    const auditor = SYSTEM_ROLE_PRESETS.find(
      (preset) => preset.key === "auditor",
    );
    expect(
      auditor?.grants.every(
        (g) =>
          g.action === "view" ||
          (g.resource === "reports" && g.action === "export"),
      ),
    ).toBe(true);
    const permissions = permissionsOf("auditor");
    expect(permissions).toContain(PERMISSIONS.reports.export);
    expect(permissions).toContain(PERMISSIONS.movementConfidentialNotes.view);
    expect(permissions).toContain(PERMISSIONS.accounts.view);
    expect(permissions).toContain(PERMISSIONS.movements.view);
  });

  test("only the auditor reads confidential notes by default (the admin holds everything)", () => {
    const withNotes = SYSTEM_ROLE_PRESETS.filter((preset) =>
      permissionsOf(preset.key).includes(
        PERMISSIONS.movementConfidentialNotes.view,
      ),
    ).map((preset) => preset.key);
    expect(withNotes).toEqual(["auditor"]);
  });

  test("nobody holds the retention purge by default", () => {
    for (const preset of SYSTEM_ROLE_PRESETS) {
      expect(permissionsOf(preset.key)).not.toContain(
        PERMISSIONS.treasuryRetention.purge,
      );
    }
  });

  test("no preset still grants the retired movements:delete", () => {
    for (const preset of SYSTEM_ROLE_PRESETS) {
      expect(
        preset.grants.some(
          (g) => g.resource === "movements" && g.action === "delete",
        ),
      ).toBe(false);
    }
  });
});
