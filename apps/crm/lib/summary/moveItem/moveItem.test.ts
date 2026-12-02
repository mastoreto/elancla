import { describe, expect, test } from "bun:test";
import { moveItem, neighbourOf } from "./moveItem";

const order = ["a", "b", "c", "d"];

describe("moveItem", () => {
  test("moves an item both ways", () => {
    expect(moveItem(order, [], "d", "a")).toEqual(["d", "a", "b", "c"]);
    expect(moveItem(order, [], "a", "c")).toEqual(["b", "c", "a", "d"]);
  });

  test("locked items stay put while the others shift around them", () => {
    expect(moveItem(order, ["b"], "d", "a")).toEqual(["d", "b", "a", "c"]);
  });

  test("a locked item neither moves nor receives", () => {
    expect(moveItem(order, ["b"], "b", "d")).toEqual(order);
    expect(moveItem(order, ["b"], "d", "b")).toEqual(order);
  });
});

describe("neighbourOf", () => {
  test("skips locked items and stops at the ends", () => {
    expect(neighbourOf(order, ["b"], "c", -1)).toBe("a");
    expect(neighbourOf(order, [], "a", -1)).toBeUndefined();
    expect(neighbourOf(order, ["d"], "c", 1)).toBeUndefined();
  });
});
