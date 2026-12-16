import { describe, expect, it } from "bun:test";
import { NO_GRACE_USED } from "@ancla/contracts";
import { type RecoveryDay, resolveRecovery } from "./resolveRecovery";

const HOUR = 3_600_000;
const START = Date.UTC(2027, 0, 1, 6);
/** Days 1..8 released one a day. */
const days: RecoveryDay[] = Array.from({ length: 8 }, (_, index) => ({
  day: index + 1,
  releaseAt: new Date(START + index * 24 * HOUR),
}));
const atDay = (day: number, hours = 2): Date =>
  new Date(START + (day - 1) * 24 * HOUR + hours * HOUR);

describe("resolveRecovery", () => {
  it("a day completed before the next one comes out is on time", () => {
    expect(
      resolveRecovery({
        day: 4,
        readAt: atDay(4),
        days,
        completedDays: new Set(),
        grace: NO_GRACE_USED,
      }),
    ).toEqual({ recovery: "on_time", spendGraceThroughDay: null });
  });

  it("the latest released day is never late", () => {
    expect(
      resolveRecovery({
        day: 8,
        readAt: atDay(8, 20),
        days,
        completedDays: new Set(),
        grace: NO_GRACE_USED,
      }).recovery,
    ).toBe("on_time");
  });

  it("the first late day spends the grace and covers every day overdue then", () => {
    expect(
      resolveRecovery({
        day: 3,
        readAt: atDay(6),
        days,
        // Days 1 and 2 were read; 3, 4 and 5 are overdue on day 6.
        completedDays: new Set([1, 2]),
        grace: NO_GRACE_USED,
      }),
    ).toEqual({ recovery: "grace", spendGraceThroughDay: 5 });
  });

  it("completing the newest overdue day first still covers the older ones", () => {
    expect(
      resolveRecovery({
        day: 5,
        readAt: atDay(6),
        days,
        completedDays: new Set([1, 2]),
        grace: NO_GRACE_USED,
      }).spendGraceThroughDay,
    ).toBe(5);
  });

  it("days the grace covered stay at full points when completed afterwards", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(
      resolveRecovery({
        day: 4,
        readAt: atDay(7),
        days,
        completedDays: new Set([1, 2, 5]),
        grace,
      }),
    ).toEqual({ recovery: "grace", spendGraceThroughDay: null });
  });

  it("a day that went overdue after the grace was spent counts half", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(
      resolveRecovery({
        day: 6,
        readAt: atDay(8),
        days,
        completedDays: new Set([1, 2, 3, 4, 5]),
        grace,
      }),
    ).toEqual({ recovery: "halved", spendGraceThroughDay: null });
  });

  it("an edition that releases everything at once has no late days", () => {
    const allAtStart = days.map(({ day }) => ({
      day,
      releaseAt: new Date(START),
    }));
    expect(
      resolveRecovery({
        day: 1,
        readAt: atDay(8),
        days: allAtStart,
        completedDays: new Set(),
        grace: NO_GRACE_USED,
      }).recovery,
    ).toBe("on_time");
  });

  it("a day outside the edition is on time", () => {
    expect(
      resolveRecovery({
        day: 99,
        readAt: atDay(8),
        days,
        completedDays: new Set(),
        grace: NO_GRACE_USED,
      }).recovery,
    ).toBe("on_time");
  });
});
