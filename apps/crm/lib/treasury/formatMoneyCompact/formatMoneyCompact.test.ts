import { describe, expect, test } from "bun:test";
import { formatMoneyCompactAmount } from "./formatMoneyCompact";

describe("formatMoneyCompactAmount", () => {
  test("writes thousands and millions short", () => {
    expect(formatMoneyCompactAmount("185000.0000", "UYU")).toBe("$U 185 mil");
    expect(formatMoneyCompactAmount("2100000.0000", "USD")).toBe("USD 2,1 M");
  });

  test("keeps small amounts whole", () => {
    expect(formatMoneyCompactAmount("450.0000", "USD")).toBe("USD 450");
  });

  test("marks a negative amount", () => {
    expect(formatMoneyCompactAmount("-8200.0000", "UYU")).toBe("−$U 8,2 mil");
  });
});
