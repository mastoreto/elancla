import { describe, expect, test } from "bun:test";
import {
  grant,
  PERMISSIONS,
  type PermissionGrant,
  SYSTEM_ROLE_PRESETS,
} from "../../authz";
import { visibleSummaryWidgets } from "./summaryWidgets";

function see(
  grants: PermissionGrant[],
  summaryWidgets: string[],
  ministryIds: string[] = [],
) {
  return [
    ...visibleSummaryWidgets({
      isAdmin: false,
      grants,
      ministryIds,
      summaryWidgets,
    }),
  ];
}

function seePreset(key: string, ministryIds: string[] = []) {
  const preset = SYSTEM_ROLE_PRESETS.find((role) => role.key === key);
  if (!preset) throw new Error(`unknown preset ${key}`);
  return see(preset.grants, preset.summaryWidgets, ministryIds);
}

describe("visibleSummaryWidgets", () => {
  test("a person without roles only gets nothing", () => {
    expect(see([], [])).toEqual([]);
  });

  test("a leader sees their own cards and no church money", () => {
    expect(seePreset("leader", ["ministry"])).toEqual([
      "my.requests",
      "my.budgetMovements",
    ]);
  });

  test("the budget card needs a ministry", () => {
    expect(seePreset("leader")).toEqual(["my.requests"]);
  });

  test("choosing a card never grants access to it", () => {
    expect(see([], ["treasury.balances", "blog.stats"])).toEqual([]);
  });

  test("church money needs the whole-church scope", () => {
    const grants = [grant(PERMISSIONS.projects.view, "ministry")];
    expect(see(grants, ["treasury.projectBudgets"])).toEqual([]);
  });

  test("a permitted card stays hidden until a role chooses it", () => {
    const grants = [grant(PERMISSIONS.blogPosts.view)];
    expect(see(grants, [])).toEqual([]);
    expect(see(grants, ["blog.stats"])).toEqual(["blog.stats"]);
  });

  test("the treasurer sees the five treasury cards", () => {
    expect(
      seePreset("treasurer").filter((key) => key.startsWith("treasury.")),
    ).toHaveLength(5);
  });

  test("an admin needs no grants, but sees only the cards chosen on the role", () => {
    const admin = visibleSummaryWidgets({
      isAdmin: true,
      grants: [],
      ministryIds: [],
      summaryWidgets: ["treasury.balances"],
    });
    expect(admin.has("treasury.balances")).toBe(true);
    expect(admin.has("blog.stats")).toBe(false);
    expect(admin.has("my.budgetMovements")).toBe(false);
  });
});
