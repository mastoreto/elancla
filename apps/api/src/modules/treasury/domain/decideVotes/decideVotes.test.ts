import { describe, expect, test } from "bun:test";
import { decideVotes } from "./decideVotes";

describe("decideVotes", () => {
  test("stays pending until a side reaches the quorum", () => {
    expect(decideVotes({ approvals: 2, rejections: 0, quorum: 3 })).toBe(
      "pending",
    );
    expect(decideVotes({ approvals: 2, rejections: 2, quorum: 3 })).toBe(
      "pending",
    );
    expect(decideVotes({ approvals: 0, rejections: 0, quorum: 1 })).toBe(
      "pending",
    );
  });

  test("approves when the approvals reach the quorum", () => {
    expect(decideVotes({ approvals: 3, rejections: 0, quorum: 3 })).toBe(
      "approved",
    );
    expect(decideVotes({ approvals: 1, rejections: 0, quorum: 1 })).toBe(
      "approved",
    );
  });

  test("rejects when the rejections reach the quorum", () => {
    expect(decideVotes({ approvals: 1, rejections: 3, quorum: 3 })).toBe(
      "rejected",
    );
  });

  test("a lower quorum takes effect on the votes already cast", () => {
    expect(decideVotes({ approvals: 2, rejections: 0, quorum: 2 })).toBe(
      "approved",
    );
  });
});
