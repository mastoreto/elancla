import { describe, expect, test } from "bun:test";
import { currentSnapshot } from "./currentSnapshot";

const revisions = [
  { entityId: "a", state: "PUBLISHED", snapshot: "a-live" },
  { entityId: "a", state: "DRAFT", snapshot: "a-draft" },
  { entityId: "b", state: "PAUSED", snapshot: "b-live" },
];

describe("currentSnapshot", () => {
  test("the revision being edited wins over the live one", () => {
    expect(currentSnapshot(revisions, "a")).toBe("a-draft");
  });

  test("falls back to the live revision, and to nothing", () => {
    expect(currentSnapshot(revisions, "b")).toBe("b-live");
    expect(currentSnapshot(revisions, "c")).toBeUndefined();
  });
});
