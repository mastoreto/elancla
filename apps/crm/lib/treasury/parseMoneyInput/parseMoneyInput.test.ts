import { describe, expect, test } from "bun:test";
import { parseMoneyInput } from "./parseMoneyInput";

describe("parseMoneyInput", () => {
  test("accepts a comma or a point as the decimal separator", () => {
    expect(parseMoneyInput("1500,50")).toBe("1500.50");
    expect(parseMoneyInput("1500.5")).toBe("1500.5");
    expect(parseMoneyInput(" 20 ")).toBe("20");
  });

  test("accepts a negative amount", () => {
    expect(parseMoneyInput("-35,5")).toBe("-35.5");
  });

  test("refuses thousands separators, letters and empty text", () => {
    for (const text of ["1.500,50", "1,500.50", "abc", "", "12,", "1,23456"]) {
      expect(parseMoneyInput(text)).toBeNull();
    }
  });
});
