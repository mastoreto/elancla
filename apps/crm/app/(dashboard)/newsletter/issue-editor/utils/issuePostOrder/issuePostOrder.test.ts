import { describe, expect, test } from "bun:test";
import { addPostId, movePostId, removePostId } from "./issuePostOrder";

describe("movePostId", () => {
  test("swaps with the neighbour", () => {
    expect(movePostId(["a", "b", "c"], 1, "up")).toEqual(["b", "a", "c"]);
    expect(movePostId(["a", "b", "c"], 1, "down")).toEqual(["a", "c", "b"]);
  });

  test("the ends do not move out of the list", () => {
    expect(movePostId(["a", "b"], 0, "up")).toEqual(["a", "b"]);
    expect(movePostId(["a", "b"], 1, "down")).toEqual(["a", "b"]);
  });

  test("does not mutate its input", () => {
    const ids = ["a", "b"];
    movePostId(ids, 0, "down");
    expect(ids).toEqual(["a", "b"]);
  });
});

describe("addPostId and removePostId", () => {
  test("adds at the end once", () => {
    expect(addPostId(["a"], "b", 6)).toEqual(["a", "b"]);
    expect(addPostId(["a"], "a", 6)).toEqual(["a"]);
  });

  test("stops at the maximum", () => {
    expect(addPostId(["a", "b"], "c", 2)).toEqual(["a", "b"]);
  });

  test("removes by id", () => {
    expect(removePostId(["a", "b"], "a")).toEqual(["b"]);
  });
});
