import { describe, expect, test } from "bun:test";
import type { LedgerAccountDto } from "@ancla/contracts";
import { summarizeLedger } from "./summarizeLedger";

const account = (
  overrides: Partial<LedgerAccountDto> & Pick<LedgerAccountDto, "kind">,
): LedgerAccountDto => ({
  accountId: crypto.randomUUID(),
  name: "Cuenta",
  bankName: null,
  number: null,
  currency: "UYU",
  openingBalance: "100.0000",
  totalIn: "50.0000",
  totalOut: "30.0000",
  closingBalance: "120.0000",
  rows: [],
  ...overrides,
});

describe("summarizeLedger", () => {
  test("puts the cash box and the safe in the cash book and the banks in the bank book", () => {
    const { sections } = summarizeLedger([
      account({ kind: "bank" }),
      account({ kind: "safe" }),
      account({ kind: "cash" }),
    ]);
    expect(sections.map((section) => section.section)).toEqual([
      "cash",
      "bank",
    ]);
    expect(sections[0]?.accounts).toHaveLength(2);
    expect(sections[1]?.accounts).toHaveLength(1);
  });

  test("leaves out a section with no accounts", () => {
    const { sections } = summarizeLedger([account({ kind: "bank" })]);
    expect(sections.map((section) => section.section)).toEqual(["bank"]);
  });

  test("sums per currency and never across currencies", () => {
    const { totals, sections } = summarizeLedger([
      account({ kind: "cash" }),
      account({ kind: "bank" }),
      account({
        kind: "bank",
        currency: "USD",
        openingBalance: "10.5000",
        totalIn: "0.0000",
        totalOut: "0.2500",
        closingBalance: "10.2500",
      }),
    ]);
    expect(totals).toEqual([
      {
        currency: "USD",
        openingBalance: "10.5000",
        totalIn: "0.0000",
        totalOut: "0.2500",
        closingBalance: "10.2500",
      },
      {
        currency: "UYU",
        openingBalance: "200.0000",
        totalIn: "100.0000",
        totalOut: "60.0000",
        closingBalance: "240.0000",
      },
    ]);
    expect(sections[0]?.totals).toHaveLength(1);
    expect(sections[1]?.totals).toHaveLength(2);
  });

  test("an empty book has no sections and no totals", () => {
    expect(summarizeLedger([])).toEqual({ sections: [], totals: [] });
  });
});
