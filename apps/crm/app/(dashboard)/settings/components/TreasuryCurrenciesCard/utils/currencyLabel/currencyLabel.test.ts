import { describe, expect, test } from "bun:test";
import { currencyName, currencySymbol } from "./currencyLabel";

describe("currencyLabel", () => {
  test("names the currencies in Spanish", () => {
    expect(currencyName("UYU").toLowerCase()).toContain("peso");
    expect(currencyName("USD").toLowerCase()).toContain("dólar");
  });

  test("gives a symbol for each one", () => {
    expect(currencySymbol("UYU")).toBe("$U");
    expect(currencySymbol("EUR")).toBe("€");
    expect(currencySymbol("CLP")).toBe("CLP");
  });
});
