import { expect, test } from "bun:test";
import { rankingGap } from "./rankingGap";

const top = [
  { position: 1, points: 90 },
  { position: 2, points: 70 },
  { position: 2, points: 70 },
  { position: 4, points: 50 },
];

test("the gap to the nearest place above", () => {
  expect(rankingGap(top, { position: 4, points: 50 })).toEqual({
    position: 2,
    points: 20,
  });
  expect(rankingGap(top, { position: 14, points: 10 })).toEqual({
    position: 4,
    points: 40,
  });
});

test("nothing above the leader", () => {
  expect(rankingGap(top, { position: 1, points: 90 })).toBeNull();
});
