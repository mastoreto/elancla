import { describe, expect, test } from "bun:test";
import { computeRunningBalances, supportsRunningBalance } from "./computeRunningBalances";

const entry = (
  id: string,
  direction: "in" | "out",
  amount: string,
  overrides: Partial<{ status: "posted" | "pending_approval"; operationDate: string }> = {},
) => ({
  id,
  direction,
  amount,
  status: "posted" as const,
  operationDate: "2026-03-10",
  ...overrides,
});

describe("computeRunningBalances", () => {
  test("starts at the anchor and walks back through the newer rows", () => {
    // Today 1000: a 300 expense came last, a 500 income before it, 800 was the start.
    const balances = computeRunningBalances({
      items: [entry("c", "out", "300.0000"), entry("b", "in", "500.0000"), entry("a", "in", "800")],
      anchorBalance: "1000.0000",
      anchorDate: "2026-03-10",
    });
    expect(balances.get("c")).toBe("1000.0000");
    expect(balances.get("b")).toBe("1300.0000");
    expect(balances.get("a")).toBe("800.0000");
  });

  test("skips the rows that do not count", () => {
    const balances = computeRunningBalances({
      items: [
        entry("pending", "out", "50", { status: "pending_approval" }),
        entry("future", "in", "70", { operationDate: "2026-04-01" }),
        entry("posted", "in", "100"),
      ],
      anchorBalance: "100.0000",
      anchorDate: "2026-03-10",
    });
    expect(balances.get("pending")).toBeNull();
    expect(balances.get("future")).toBeNull();
    expect(balances.get("posted")).toBe("100.0000");
  });

  test("a voided entry and its counter-entry cancel out", () => {
    const balances = computeRunningBalances({
      items: [
        entry("counter", "out", "40"),
        entry("original", "in", "40"),
        entry("base", "in", "10"),
      ],
      anchorBalance: "10.0000",
      anchorDate: "2026-03-10",
    });
    expect(balances.get("counter")).toBe("10.0000");
    expect(balances.get("original")).toBe("50.0000");
    expect(balances.get("base")).toBe("10.0000");
  });
});

describe("supportsRunningBalance", () => {
  const Account = "01900000-0000-7000-8000-000000000001";

  test("needs one account", () => {
    expect(supportsRunningBalance({})).toBe(false);
  });

  test("allows the account and a period only", () => {
    expect(supportsRunningBalance({ accountId: Account })).toBe(true);
    expect(
      supportsRunningBalance({ accountId: Account, from: "2026-01-01", to: "2026-01-31" }),
    ).toBe(true);
    expect(supportsRunningBalance({ accountId: Account, kind: "income" })).toBe(false);
    expect(supportsRunningBalance({ accountId: Account, q: "luz" })).toBe(false);
  });
});
