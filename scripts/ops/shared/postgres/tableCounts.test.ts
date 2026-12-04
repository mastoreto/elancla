import { describe, expect, test } from "bun:test";
import { compareTableCounts, parseTableCounts } from "./tableCounts";

describe("parseTableCounts", () => {
  test("reads table|count lines and ignores blanks", () => {
    expect(parseTableCounts("organizations|1\nusers|0\n\n")).toEqual({
      organizations: 1,
      users: 0,
    });
  });
});

describe("compareTableCounts", () => {
  test("is empty for identical snapshots", () => {
    expect(compareTableCounts({ users: 2 }, { users: 2 })).toEqual([]);
  });

  test("reports changed and missing tables", () => {
    expect(
      compareTableCounts({ users: 2, orgs: 1 }, { users: 3, extra: 1 }),
    ).toEqual([
      "extra: expected missing, got 1",
      "orgs: expected 1, got missing",
      "users: expected 2, got 3",
    ]);
  });
});
