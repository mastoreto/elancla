import { describe, expect, test } from "bun:test";
import { grant, PERMISSIONS } from "@ancla/contracts";
import { availableSummaryWidgets, toStoredSummaryWidgets } from "./summaryWidgets";

const access = {
  isAdmin: false,
  grants: [grant(PERMISSIONS.requests.create, "own"), grant(PERMISSIONS.blogPosts.view)],
};

describe("summary widgets of a role", () => {
  test("ticks the fixed card and the chosen ones that are permitted", () => {
    expect(availableSummaryWidgets(access, ["blog.stats", "treasury.balances"])).toEqual([
      "my.requests",
      "blog.stats",
    ]);
  });

  test("saves neither fixed cards nor cards without their permission", () => {
    expect(toStoredSummaryWidgets(access, ["blog.stats", "treasury.balances"])).toEqual([
      "blog.stats",
    ]);
  });
});
