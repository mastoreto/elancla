import { describe, expect, test } from "bun:test";
import { flagQuizAttempt } from "./flagQuizAttempt";

const startedAt = new Date("2027-01-13T10:00:00.000Z");
const expiresAt = new Date("2027-01-13T10:10:00.000Z");
const after = (seconds: number) =>
  new Date(startedAt.getTime() + seconds * 1000);
const flag = (seconds: number, leaves: number) =>
  flagQuizAttempt({
    startedAt,
    expiresAt,
    submittedAt: after(seconds),
    leaves,
  });

describe("flagQuizAttempt", () => {
  test("a normal attempt is not flagged", () => {
    expect(flag(120, 0)).toBeNull();
    expect(flag(300, 2)).toBeNull();
  });

  test("finishing in less than 15 seconds is too fast", () => {
    expect(flag(14, 0)).toBe("too_fast");
    expect(flag(15, 0)).toBeNull();
  });

  test("using almost all the time without a single leave is flagged", () => {
    expect(flag(540, 0)).toBe("near_full_time_no_leaves");
    expect(flag(539, 0)).toBeNull();
    expect(flag(590, 1)).toBeNull();
  });

  test("an answer long after the limit is late; a few seconds of network are not", () => {
    expect(flag(600 + 20, 3)).toBeNull();
    expect(flag(600 + 31, 3)).toBe("late");
    expect(flag(900, 0)).toBe("late");
  });
});
