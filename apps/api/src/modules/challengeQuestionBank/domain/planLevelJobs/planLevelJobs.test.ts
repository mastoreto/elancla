import { describe, expect, test } from "bun:test";
import { planLevelJobs } from "./planLevelJobs";

const some = (level: number, status: string, amount: number) =>
  Array.from({ length: amount }, () => ({ level, status }));

describe("planLevelJobs", () => {
  test("an empty bank asks for 25 of every level", () => {
    expect(planLevelJobs([])).toEqual([
      { level: 1, count: 25 },
      { level: 2, count: 25 },
      { level: 3, count: 25 },
    ]);
  });

  test("completes only what is missing and skips full levels; discarded ones do not count", () => {
    const questions = [
      ...some(1, "APPROVED", 20),
      ...some(1, "PENDING", 3),
      ...some(1, "DISCARDED", 9),
      ...some(2, "PENDING", 25),
    ];
    expect(planLevelJobs(questions)).toEqual([
      { level: 1, count: 2 },
      { level: 3, count: 25 },
    ]);
  });

  test("only the wanted levels", () => {
    expect(planLevelJobs([], [3])).toEqual([{ level: 3, count: 25 }]);
  });
});
