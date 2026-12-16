import { describe, expect, test } from "bun:test";
import type { BalanceRowDto } from "@ancla/contracts";
import { buildFundBalances } from "./buildFundBalances";

const row = (id: string, name: string, currency: string, balance: string): BalanceRowDto => ({
  id,
  name,
  currency,
  balance,
});

describe("buildFundBalances", () => {
  test("gives one line per fund and currency, sorted by fund name and currency", () => {
    const lines = buildFundBalances([
      row("m", "Jóvenes", "UYU", "2500.0000"),
      row("g", "Fondo general", "USD", "300.5000"),
      row("g", "Fondo general", "UYU", "125000.0000"),
    ]);
    expect(lines.map((line) => [line.name, line.currency, line.value])).toEqual([
      ["Fondo general", "USD", "USD 300,50"],
      ["Fondo general", "UYU", "UYU 125.000,00"],
      ["Jóvenes", "UYU", "UYU 2.500,00"],
    ]);
    expect(new Set(lines.map((line) => line.id)).size).toBe(3);
  });

  test("marks an overdrawn fund", () => {
    const [line] = buildFundBalances([row("g", "Fondo general", "UYU", "-40.0000")]);
    expect(line?.overdrawn).toBe(true);
    expect(line?.value).toBe("UYU -40,00");
  });

  test("without funds there is nothing to show", () => {
    expect(buildFundBalances([])).toEqual([]);
  });
});
