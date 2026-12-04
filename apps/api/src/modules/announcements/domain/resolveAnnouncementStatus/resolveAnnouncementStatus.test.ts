import { describe, expect, test } from "bun:test";
import { resolveAnnouncementStatus } from "./resolveAnnouncementStatus";

const snapshot = {
  startsAt: "2026-12-10T03:00:00.000Z",
  endsAt: "2026-12-20T03:00:00.000Z",
};
const live = (state: string) => ({ state, snapshot });

const BEFORE = new Date("2026-12-09T12:00:00Z");
const DURING = new Date("2026-12-15T12:00:00Z");
const AFTER = new Date("2026-12-21T12:00:00Z");

describe("resolveAnnouncementStatus", () => {
  test("with nothing yet it is a draft", () => {
    expect(
      resolveAnnouncementStatus({ live: null, working: null, now: DURING }),
    ).toBe("draft");
  });

  test.each([
    ["DRAFT", "draft"],
    ["CHANGES_REQUESTED", "draft"],
    ["IN_REVIEW", "in_review"],
  ])("a working %s with nothing live is %s", (state, expected) => {
    expect(
      resolveAnnouncementStatus({
        live: null,
        working: { state },
        now: DURING,
      }),
    ).toBe(expected);
  });

  test.each([
    [BEFORE, "scheduled"],
    [DURING, "active"],
    [AFTER, "expired"],
  ])("a published one at %p is %s", (now, expected) => {
    expect(
      resolveAnnouncementStatus({
        live: live("PUBLISHED"),
        working: null,
        now,
      }),
    ).toBe(expected);
  });

  test("a paused one is paused whatever its period says", () => {
    expect(
      resolveAnnouncementStatus({
        live: live("PAUSED"),
        working: null,
        now: DURING,
      }),
    ).toBe("paused");
  });

  test("edits in review do not change what a published one is", () => {
    expect(
      resolveAnnouncementStatus({
        live: live("PUBLISHED"),
        working: { state: "IN_REVIEW" },
        now: DURING,
      }),
    ).toBe("active");
  });

  test("the end instant is already expired", () => {
    expect(
      resolveAnnouncementStatus({
        live: live("PUBLISHED"),
        working: null,
        now: new Date(snapshot.endsAt),
      }),
    ).toBe("expired");
  });
});
