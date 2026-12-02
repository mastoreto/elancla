import { describe, expect, test } from "bun:test";
import { applyLayout } from "./applyLayout";

describe("applyLayout", () => {
  test("keeps the saved order, appends new cards and drops absent ones", () => {
    expect(applyLayout(["a", "b", "c"], ["c", "gone", "a"])).toEqual(["c", "a", "b"]);
  });

  test("without a saved order keeps the default one", () => {
    expect(applyLayout(["a", "b"], [])).toEqual(["a", "b"]);
  });
});
