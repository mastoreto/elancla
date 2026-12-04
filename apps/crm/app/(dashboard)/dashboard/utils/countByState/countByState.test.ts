import { describe, expect, test } from "bun:test";
import { countByState } from "./countByState";

describe("countByState", () => {
  test("counts live, in review and drafts, with returned ones as drafts", () => {
    const published = { state: "published" as const };
    expect(
      countByState([
        { live: published, working: null },
        { live: published, working: { state: "in_review" } },
        { live: null, working: { state: "draft" } },
        { live: null, working: { state: "changes_requested" } },
        { live: { state: "paused" }, working: null },
      ]),
    ).toEqual({ published: 2, inReview: 1, drafts: 2 });
  });
});
