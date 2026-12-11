import { describe, expect, test } from "bun:test";
import { parseRankingWeek } from "./parseRankingWeek";

describe("parseRankingWeek", () => {
  test("reads a positive whole number", () => {
    expect(parseRankingWeek("3")).toBe(3);
  });

  test("is undefined (the total) when missing or not a week", () => {
    expect(parseRankingWeek(undefined)).toBeUndefined();
    expect(parseRankingWeek("")).toBeUndefined();
    expect(parseRankingWeek("0")).toBeUndefined();
    expect(parseRankingWeek("-2")).toBeUndefined();
    expect(parseRankingWeek("1.5")).toBeUndefined();
    expect(parseRankingWeek("abc")).toBeUndefined();
  });
});
