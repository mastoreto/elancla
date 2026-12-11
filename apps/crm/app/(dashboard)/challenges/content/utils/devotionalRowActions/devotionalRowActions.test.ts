import { describe, expect, test } from "bun:test";
import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { devotionalRowActions } from "./devotionalRowActions";

type Revision = NonNullable<ChallengeDevotionalListItemDto["live"]>;
const revision = (state: Revision["state"]) => ({ state }) as Revision;
const ALL = { canPublish: true, canDelete: true };

describe("devotionalRowActions", () => {
  test("a draft can be edited, inspected and deleted but not paused", () => {
    expect(devotionalRowActions({ live: null, working: revision("draft") }, ALL, false)).toEqual([
      "edit",
      "history",
      "delete",
    ]);
  });

  test("a published one that shows on the site can be seen and paused, not deleted", () => {
    expect(devotionalRowActions({ live: revision("published"), working: null }, ALL, true)).toEqual(
      ["edit", "view-site", "pause", "history"],
    );
  });

  test("a paused one is resumed only with nothing in progress", () => {
    const paused = revision("paused");
    expect(devotionalRowActions({ live: paused, working: null }, ALL, false)).toContain("resume");
    expect(
      devotionalRowActions({ live: paused, working: revision("draft") }, ALL, false),
    ).not.toContain("resume");
  });

  test("the permissions to publish and delete gate their actions", () => {
    const none = { canPublish: false, canDelete: false };
    expect(devotionalRowActions({ live: null, working: null }, none, false)).toEqual([
      "edit",
      "history",
    ]);
    expect(
      devotionalRowActions({ live: revision("published"), working: null }, none, false),
    ).toEqual(["edit", "history"]);
  });
});
