import { describe, expect, test } from "bun:test";
import { firstDayOfMonth, parseLedgerSearch, parsePeriodSearch } from "./parsePrintSearch";

const ACCOUNT = "3f1c9a52-7d0e-4c8b-9a41-5b6d2e8f0a13";

describe("parsePeriodSearch", () => {
  test("keeps real days", () => {
    expect(parsePeriodSearch({ from: "2026-01-01", to: "2026-01-31" })).toEqual({
      from: "2026-01-01",
      to: "2026-01-31",
    });
  });

  test("ignores what is not a calendar day", () => {
    expect(parsePeriodSearch({ from: "2026-02-30", to: "ayer" })).toEqual({
      from: undefined,
      to: undefined,
    });
  });

  test("reads the first of a repeated parameter", () => {
    expect(parsePeriodSearch({ from: ["2026-03-01", "2026-04-01"] }).from).toBe("2026-03-01");
  });
});

describe("parseLedgerSearch", () => {
  test("adds the account when it is an id", () => {
    expect(parseLedgerSearch({ accountId: ACCOUNT }).accountId).toBe(ACCOUNT);
    expect(parseLedgerSearch({ accountId: "all" }).accountId).toBeUndefined();
    expect(parseLedgerSearch({ accountId: "" }).accountId).toBeUndefined();
  });
});

describe("firstDayOfMonth", () => {
  test("goes back to day one of the same month", () => {
    expect(firstDayOfMonth("2026-12-16")).toBe("2026-12-01");
  });
});
