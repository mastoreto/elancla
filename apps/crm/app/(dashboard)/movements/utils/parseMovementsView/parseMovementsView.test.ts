import { describe, expect, test } from "bun:test";
import { MOVEMENTS_MAX_ROWS, MOVEMENTS_PAGE_ROWS, parseMovementsView } from "./parseMovementsView";

const ACCOUNT_ID = "01900000-0000-7000-8000-000000000001";

describe("parseMovementsView", () => {
  test("an empty address is the plain list", () => {
    expect(parseMovementsView({})).toEqual({
      filters: {},
      rows: MOVEMENTS_PAGE_ROWS,
      detailId: null,
    });
  });

  test("reads the filters the API accepts", () => {
    const view = parseMovementsView({
      from: "2026-01-01",
      to: "2026-01-31",
      kind: "expense",
      accountId: ACCOUNT_ID,
      q: "luz",
      documentStatus: "pending",
      minAmount: "100.50",
    });
    expect(view.filters).toEqual({
      from: "2026-01-01",
      to: "2026-01-31",
      kind: "expense",
      accountId: ACCOUNT_ID,
      q: "luz",
      documentStatus: "pending",
      minAmount: "100.50",
    });
  });

  test("drops what the API would refuse and keeps the rest", () => {
    const view = parseMovementsView({
      from: "yesterday",
      kind: "gift",
      accountId: "not-an-id",
      currency: "usd",
      q: "luz",
    });
    expect(view.filters).toEqual({ q: "luz" });
  });

  test("takes the first of a repeated parameter and ignores blanks", () => {
    expect(parseMovementsView({ q: ["a", "b"], kind: "" }).filters).toEqual({ q: "a" });
  });

  test("clamps the number of rows", () => {
    expect(parseMovementsView({ rows: "10" }).rows).toBe(MOVEMENTS_PAGE_ROWS);
    expect(parseMovementsView({ rows: "abc" }).rows).toBe(MOVEMENTS_PAGE_ROWS);
    expect(parseMovementsView({ rows: "150" }).rows).toBe(150);
    expect(parseMovementsView({ rows: "99999" }).rows).toBe(MOVEMENTS_MAX_ROWS);
  });

  test("the open movement must be an id", () => {
    expect(parseMovementsView({ detail: ACCOUNT_ID }).detailId).toBe(ACCOUNT_ID);
    expect(parseMovementsView({ detail: "x" }).detailId).toBeNull();
  });
});
