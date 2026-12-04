import { describe, expect, test } from "bun:test";
import { isAnnouncementActive } from "./isAnnouncementActive";

const period = {
  startsAt: "2026-12-01T03:00:00.000Z",
  endsAt: "2026-12-31T03:00:00.000Z",
};

describe("isAnnouncementActive", () => {
  test("is not active before it starts", () => {
    expect(isAnnouncementActive(period, new Date("2026-12-01T02:59:59Z"))).toBe(
      false,
    );
  });

  test("is active at the very start", () => {
    expect(isAnnouncementActive(period, new Date("2026-12-01T03:00:00Z"))).toBe(
      true,
    );
  });

  test("is active in the middle of the period", () => {
    expect(isAnnouncementActive(period, new Date("2026-12-15T12:00:00Z"))).toBe(
      true,
    );
  });

  test("is not active at the end instant (the end is exclusive)", () => {
    expect(isAnnouncementActive(period, new Date("2026-12-31T03:00:00Z"))).toBe(
      false,
    );
  });

  test("compares instants, whatever offset the dates are written with", () => {
    const withOffset = {
      startsAt: "2026-12-01T00:00:00-03:00",
      endsAt: "2026-12-31T00:00:00-03:00",
    };
    expect(
      isAnnouncementActive(withOffset, new Date("2026-12-01T03:00:00Z")),
    ).toBe(true);
    expect(
      isAnnouncementActive(withOffset, new Date("2026-12-01T02:59:59Z")),
    ).toBe(false);
  });
});
