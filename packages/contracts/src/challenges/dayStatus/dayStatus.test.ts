import { expect, test } from "bun:test";
import { dayStatus } from "./dayStatus";

test("read wins, then today, then missed or future", () => {
  const input = { readDays: new Set([1, 5]), latestAvailableDay: 5 };
  expect(dayStatus(1, input)).toBe("read");
  expect(dayStatus(5, input)).toBe("read");
  expect(dayStatus(2, input)).toBe("missed");
  expect(dayStatus(6, input)).toBe("future");
  expect(dayStatus(5, { ...input, readDays: new Set() })).toBe("today");
});
