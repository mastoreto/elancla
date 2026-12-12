import { describe, expect, test } from "bun:test";
import {
  createLeaveTracker,
  formatCountdown,
  formatPoints,
} from "./quizFairPlay";

describe("createLeaveTracker", () => {
  test("an absence of a second or more counts once when the participant returns", () => {
    const tracker = createLeaveTracker();
    tracker.markAway(1000);
    expect(tracker.isAway()).toBe(true);
    expect(tracker.markBack(2500)).toBe(true);
    expect(tracker.isAway()).toBe(false);
  });

  test("blur and visibilitychange of the same absence are one leave", () => {
    const tracker = createLeaveTracker();
    tracker.markAway(1000);
    tracker.markAway(1010);
    expect(tracker.markBack(5000)).toBe(true);
    expect(tracker.markBack(5010)).toBe(false);
  });

  test("an absence shorter than a second is ignored", () => {
    const tracker = createLeaveTracker();
    tracker.markAway(1000);
    expect(tracker.markBack(1999)).toBe(false);
    tracker.markAway(3000);
    expect(tracker.markBack(4000)).toBe(true);
  });

  test("coming back without having left counts nothing", () => {
    expect(createLeaveTracker().markBack(10)).toBe(false);
  });
});

describe("formatPoints", () => {
  test("whole points have no decimals, halves have one", () => {
    expect(formatPoints(15, "es")).toBe("15");
    expect(formatPoints(7.5, "en")).toBe("7.5");
    expect(formatPoints(7.5, "es")).toBe("7,5");
    expect(formatPoints(7.5, "pt")).toBe("7,5");
    expect(formatPoints(0, "es")).toBe("0");
  });
});

describe("formatCountdown", () => {
  test("shows minutes and padded seconds, and never goes negative", () => {
    expect(formatCountdown(600)).toBe("10:00");
    expect(formatCountdown(65)).toBe("1:05");
    expect(formatCountdown(9.4)).toBe("0:09");
    expect(formatCountdown(-3)).toBe("0:00");
  });
});
