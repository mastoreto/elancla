import { describe, expect, it } from "bun:test";
import {
  graceNoticeKind,
  lateDayRecovery,
  lateDayValue,
  NO_GRACE_USED,
  releasesDayByDay,
} from "./streakGrace";

describe("lateDayValue", () => {
  it("is full while the grace is unused", () => {
    expect(lateDayValue(NO_GRACE_USED, 3)).toBe("full");
  });

  it("keeps the days the grace covered at full and halves the later ones", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(lateDayValue(grace, 5)).toBe("full");
    expect(lateDayValue(grace, 2)).toBe("full");
    expect(lateDayValue(grace, 6)).toBe("half");
  });
});

describe("lateDayRecovery", () => {
  it("maps the value to the recovery stored on the day", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(lateDayRecovery(NO_GRACE_USED, 3)).toBe("grace");
    expect(lateDayRecovery(grace, 4)).toBe("grace");
    expect(lateDayRecovery(grace, 9)).toBe("halved");
  });
});

describe("graceNoticeKind", () => {
  it("tells whether the grace is available, covers the day or is gone", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(graceNoticeKind(NO_GRACE_USED, 3)).toBe("available");
    expect(graceNoticeKind(grace, 5)).toBe("covered");
    expect(graceNoticeKind(grace, 6)).toBe("half");
  });
});

describe("releasesDayByDay", () => {
  it("is true when the days come out at different times", () => {
    expect(
      releasesDayByDay(["2027-01-01T09:00:00Z", "2027-01-02T09:00:00Z"]),
    ).toBe(true);
  });

  it("is false when everything opens at once, or there is nothing", () => {
    const start = new Date("2027-01-01T09:00:00Z");
    expect(releasesDayByDay([start, "2027-01-01T09:00:00Z"])).toBe(false);
    expect(releasesDayByDay([])).toBe(false);
  });
});
