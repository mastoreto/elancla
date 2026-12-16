import { describe, expect, test } from "bun:test";
import { formatAmount, formatMoney } from "./formatMoney";

describe("formatMoney", () => {
  test("shows two decimals with the local separators", () => {
    expect(formatMoney("1500.5000", "UYU")).toBe("UYU 1.500,50");
    expect(formatMoney("0", "USD")).toBe("USD 0,00");
    expect(formatMoney("1234567.8900", "UYU")).toBe("UYU 1.234.567,89");
  });

  test("rounds the extra decimals half away from zero", () => {
    expect(formatMoney("10.0050", "UYU")).toBe("UYU 10,01");
    expect(formatMoney("10.0049", "UYU")).toBe("UYU 10,00");
    expect(formatMoney("-10.0050", "UYU")).toBe("UYU -10,01");
  });

  test("keeps the sign of a negative amount and drops it for a zero one", () => {
    expect(formatMoney("-35.5", "UYU")).toBe("UYU -35,50");
    expect(formatMoney("-0.0001", "UYU")).toBe("UYU 0,00");
  });

  test("does not lose precision on large amounts", () => {
    expect(formatMoney("999999999999999.9999", "UYU")).toBe("UYU 1.000.000.000.000.000,00");
  });
});

describe("formatAmount", () => {
  test("writes the amount without the currency", () => {
    expect(formatAmount("1500.5000")).toBe("1.500,50");
    expect(formatAmount("-35.5")).toBe("-35,50");
    expect(formatAmount("0")).toBe("0,00");
  });
});
