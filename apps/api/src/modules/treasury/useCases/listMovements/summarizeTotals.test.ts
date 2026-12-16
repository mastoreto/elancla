import { describe, expect, test } from "bun:test";
import { Prisma } from "@ancla/db";
import { summarizeTotals } from "./summarizeTotals";

const money = (value: string) => new Prisma.Decimal(value);

describe("summarizeTotals", () => {
  test("turns net flows into income, expense and net per currency", () => {
    expect(
      summarizeTotals([
        { currency: "UYU", kind: "INCOME", net: money("250") },
        { currency: "UYU", kind: "EXPENSE", net: money("-70") },
        { currency: "USD", kind: "INCOME", net: money("30.5") },
      ]),
    ).toEqual([
      { currency: "USD", income: "30.5000", expense: "0.0000", net: "30.5000" },
      {
        currency: "UYU",
        income: "250.0000",
        expense: "70.0000",
        net: "180.0000",
      },
    ]);
  });

  test("a voided expense nets to zero and shows as no spending", () => {
    expect(
      summarizeTotals([{ currency: "UYU", kind: "EXPENSE", net: money("0") }]),
    ).toEqual([
      { currency: "UYU", income: "0.0000", expense: "0.0000", net: "0.0000" },
    ]);
  });

  test("no entries, no totals", () => {
    expect(summarizeTotals([])).toEqual([]);
  });
});
