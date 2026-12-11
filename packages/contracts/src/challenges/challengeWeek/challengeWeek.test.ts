import { describe, expect, test } from "bun:test";
import { challengeWeekOf, challengeWeeksIn } from "./challengeWeek";

describe("challengeWeekOf", () => {
  test("groups days by seven", () => {
    expect(challengeWeekOf(1)).toBe(1);
    expect(challengeWeekOf(7)).toBe(1);
    expect(challengeWeekOf(8)).toBe(2);
    expect(challengeWeekOf(14)).toBe(2);
    expect(challengeWeekOf(15)).toBe(3);
  });
});

describe("challengeWeeksIn", () => {
  test("counts a partial last week and an empty edition", () => {
    expect(challengeWeeksIn(0)).toBe(0);
    expect(challengeWeeksIn(21)).toBe(3);
    expect(challengeWeeksIn(22)).toBe(4);
  });
});
