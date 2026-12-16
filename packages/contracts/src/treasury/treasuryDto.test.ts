import { describe, expect, test } from "bun:test";
import { createFundBody } from "./fundDto";
import { moneyAmountSchema, positiveMoneyAmountSchema } from "./moneyAmount";
import { createTreasuryAccountBody } from "./treasuryAccountDto";
import { updateTreasuryLegalBody } from "./treasuryLegalDto";
import { updateTreasurySettingsBody } from "./treasurySettingsDto";

const BANK_ID = "0197f1a0-0000-7000-8000-000000000001";

describe("moneyAmountSchema", () => {
  test("accepts decimal strings with up to 4 decimals, negatives included", () => {
    for (const value of [
      "0",
      "10",
      "-5.5",
      "1500.0000",
      "999999999999999.9999",
    ]) {
      expect(moneyAmountSchema.safeParse(value).success).toBe(true);
    }
  });

  test("rejects floats, comma decimals, extra decimals and text", () => {
    for (const value of [1.5, "1,5", "1.23456", "", "abc", "1e3", "-"]) {
      expect(moneyAmountSchema.safeParse(value).success).toBe(false);
    }
  });

  test("a positive amount excludes zero and negatives", () => {
    expect(positiveMoneyAmountSchema.safeParse("0.0001").success).toBe(true);
    expect(positiveMoneyAmountSchema.safeParse("0").success).toBe(false);
    expect(positiveMoneyAmountSchema.safeParse("-1").success).toBe(false);
  });
});

describe("createTreasuryAccountBody", () => {
  const cash = { kind: "cash", name: "Caja", currency: "UYU" };

  test("cash and safe accounts have no bank or number", () => {
    expect(createTreasuryAccountBody.safeParse(cash).success).toBe(true);
    expect(
      createTreasuryAccountBody.safeParse({ ...cash, bankId: BANK_ID }).success,
    ).toBe(false);
    expect(
      createTreasuryAccountBody.safeParse({ ...cash, number: "1" }).success,
    ).toBe(false);
  });

  test("a bank account needs its bank", () => {
    const bank = { ...cash, kind: "bank" };
    expect(createTreasuryAccountBody.safeParse(bank).success).toBe(false);
    expect(
      createTreasuryAccountBody.safeParse({ ...bank, bankId: BANK_ID }).success,
    ).toBe(true);
  });

  test("the opening balance defaults to zero", () => {
    const parsed = createTreasuryAccountBody.parse(cash);
    expect(parsed.openingBalance).toBe("0");
  });
});

describe("createFundBody", () => {
  test("general or a ministry, never a project", () => {
    expect(createFundBody.safeParse({ kind: "general" }).success).toBe(true);
    expect(
      createFundBody.safeParse({ kind: "ministry", ministryId: BANK_ID })
        .success,
    ).toBe(true);
    expect(createFundBody.safeParse({ kind: "ministry" }).success).toBe(false);
    expect(createFundBody.safeParse({ kind: "project" }).success).toBe(false);
  });
});

describe("updateTreasurySettingsBody", () => {
  const valid = {
    startDate: "2024-01-01",
    approvalQuorum: 3,
    retentionYears: 5,
    version: 0,
  };

  test("accepts the D-69 defaults", () => {
    expect(updateTreasurySettingsBody.safeParse(valid).success).toBe(true);
  });

  test("keeps the retention at five years or more", () => {
    expect(
      updateTreasurySettingsBody.safeParse({ ...valid, retentionYears: 4 })
        .success,
    ).toBe(false);
    expect(
      updateTreasurySettingsBody.safeParse({ ...valid, retentionYears: 10 })
        .success,
    ).toBe(true);
  });
});

describe("updateTreasuryLegalBody", () => {
  test("strips the separators of the RUT and turns empty texts into null", () => {
    const parsed = updateTreasuryLegalBody.parse({
      legalName: " Iglesia ",
      taxId: "21.703.945-0012",
      legalPersonhoodNumber: "",
      legalAddress: null,
    });
    expect(parsed).toEqual({
      legalName: "Iglesia",
      taxId: "217039450012",
      legalPersonhoodNumber: null,
      legalAddress: null,
    });
  });
});
