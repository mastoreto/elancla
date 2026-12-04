import { describe, expect, test } from "bun:test";
import { nextAnnouncementFirstLiveAt } from "./fixAnnouncementFirstLiveAt";

const NOW = new Date("2026-12-04T12:00:00Z");

describe("nextAnnouncementFirstLiveAt", () => {
  test("the first time live it is now", () => {
    expect(nextAnnouncementFirstLiveAt(null, NOW)).toEqual(NOW);
  });

  test("once set it never moves", () => {
    expect(
      nextAnnouncementFirstLiveAt(new Date("2026-01-01T00:00:00Z"), NOW),
    ).toBe(null);
  });
});
