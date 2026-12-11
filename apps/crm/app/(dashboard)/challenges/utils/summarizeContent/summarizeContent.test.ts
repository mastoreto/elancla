import { describe, expect, test } from "bun:test";
import { summarizeContent, upcomingContent } from "./summarizeContent";

const NOW = new Date("2027-01-10T12:00:00Z");
const LIVE = { id: "r", number: 1 } as never;

const item = (day: number, releaseAt: string | null, live: unknown = LIVE) => ({
  day,
  releaseAt,
  live: live as never,
});

const ITEMS = [
  item(1, "2027-01-09T09:00:00Z"),
  item(2, "2027-01-10T09:00:00Z"),
  item(3, "2027-01-11T09:00:00Z"),
  item(4, "2027-01-12T09:00:00Z", null),
  item(5, null, null),
];

describe("summarizeContent", () => {
  test("counts what is published and what still waits for its day", () => {
    expect(summarizeContent(ITEMS, NOW)).toEqual({ total: 5, published: 3, pendingRelease: 1 });
  });
});

describe("upcomingContent", () => {
  test("lists what is yet to be released, soonest first, up to the limit", () => {
    expect(upcomingContent(ITEMS, NOW, 5).map((entry) => entry.day)).toEqual([3, 4]);
    expect(upcomingContent(ITEMS, NOW, 1).map((entry) => entry.day)).toEqual([3]);
  });
});
