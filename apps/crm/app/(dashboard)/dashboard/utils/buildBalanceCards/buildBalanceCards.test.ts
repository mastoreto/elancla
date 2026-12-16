import { describe, expect, test } from "bun:test";
import type { BalanceRowDto, MovementTotalsDto, TreasuryAccountDto } from "@ancla/contracts";
import { buildBalanceCards } from "./buildBalanceCards";

const account = (id: string, kind: TreasuryAccountDto["kind"], currency: string) =>
  ({ id, kind, currency, name: id }) as TreasuryAccountDto;
const row = (id: string, currency: string, balance: string): BalanceRowDto => ({
  id,
  name: id,
  currency,
  balance,
});

const accounts = [
  account("cash", "cash", "UYU"),
  account("safe", "safe", "UYU"),
  account("brou", "bank", "UYU"),
  account("cashUsd", "cash", "USD"),
  account("brouUsd", "bank", "USD"),
];
const balances = [
  row("cash", "UYU", "100000.0000"),
  row("safe", "UYU", "85000.0000"),
  row("brou", "UYU", "520000.0000"),
  row("cashUsd", "USD", "450.0000"),
  row("brouUsd", "USD", "2800.0000"),
];
const monthTotals: MovementTotalsDto[] = [
  { currency: "UYU", income: "170000.0000", expense: "46000.0000", net: "124000.0000" },
];

describe("buildBalanceCards", () => {
  const cards = buildBalanceCards({ accounts, balances, monthTotals });
  const byId = (id: string) => cards.find((card) => card.id === id);

  test("leads with the first currency and sums cash with the safe", () => {
    expect(byId("cash")?.value).toBe("$U 185 mil");
    expect(byId("bank")?.value).toBe("$U 520 mil");
  });

  test("the other currencies go in the detail", () => {
    expect(byId("cash")?.detail).toBe("+ USD 450");
    expect(byId("bank")?.detail).toBe("+ USD 2,8 mil");
  });

  test("the month's income and net come from the totals", () => {
    expect(byId("income")?.value).toBe("$U 170 mil");
    expect(byId("net")?.value).toBe("$U 124 mil");
    expect(byId("net")?.detail).toBe("$U 705 mil de saldo total");
    expect(byId("net")?.highlighted).toBe(true);
  });

  test("without accounts every figure is a dash", () => {
    const empty = buildBalanceCards({ accounts: [], balances: [], monthTotals: [] });
    expect(empty.map((card) => card.value)).toEqual(["—", "—", "—", "—"]);
  });

  test("a quiet month reads zero", () => {
    const quiet = buildBalanceCards({ accounts, balances, monthTotals: [] });
    expect(quiet.find((card) => card.id === "income")?.value).toBe("$U 0");
  });
});
