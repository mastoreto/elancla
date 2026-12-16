import { describe, expect, test } from "bun:test";
import { moveCategory } from "./moveCategory";

describe("moveCategory", () => {
  test("moves one place up or down", () => {
    expect(moveCategory(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveCategory(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });

  test("leaves the order alone at the edges or for an unknown id", () => {
    expect(moveCategory(["a", "b"], "a", "up")).toEqual(["a", "b"]);
    expect(moveCategory(["a", "b"], "b", "down")).toEqual(["a", "b"]);
    expect(moveCategory(["a", "b"], "z", "down")).toEqual(["a", "b"]);
  });

  test("does not change the list it receives", () => {
    const ids = ["a", "b"];
    moveCategory(ids, "a", "down");
    expect(ids).toEqual(["a", "b"]);
  });
});
