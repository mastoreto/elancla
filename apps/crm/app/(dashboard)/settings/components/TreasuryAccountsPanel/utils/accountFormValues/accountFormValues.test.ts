import { describe, expect, test } from "bun:test";
import type { TreasuryAccountDto } from "@ancla/contracts";
import {
  NEW_BANK_OPTION,
  toAccountFormValues,
  toCreateAccountBody,
  toUpdateAccountBody,
  validateAccountForm,
} from "./accountFormValues";

const BANK_ID = "01900000-0000-7000-8000-000000000001";

const account: TreasuryAccountDto = {
  id: "01900000-0000-7000-8000-000000000002",
  name: "BROU pesos",
  kind: "bank",
  bankId: BANK_ID,
  bankName: "BROU",
  number: "001234567-00001",
  holder: "Iglesia El Ancla",
  currency: "UYU",
  openingBalance: "1500.5000",
  version: 3,
  archivedAt: null,
};

describe("toAccountFormValues", () => {
  test("a new account starts as a bank account in the first enabled currency", () => {
    const values = toAccountFormValues(null, "UYU");
    expect(values).toMatchObject({ kind: "bank", currency: "UYU", openingBalance: "0,00" });
  });

  test("an existing account shows its balance with a decimal comma", () => {
    expect(toAccountFormValues(account, "USD")).toMatchObject({
      currency: "UYU",
      bankId: BANK_ID,
      openingBalance: "1500,50",
    });
  });
});

describe("validateAccountForm", () => {
  const valid = { ...toAccountFormValues(account, "UYU") };

  test("a complete bank account has no errors", () => {
    expect(validateAccountForm(valid)).toEqual({});
  });

  test("a bank account needs a bank, and a typed bank needs its name", () => {
    expect(validateAccountForm({ ...valid, bankId: "" }).bankId).toBeDefined();
    expect(
      validateAccountForm({ ...valid, bankId: NEW_BANK_OPTION, newBankName: " " }).newBankName,
    ).toBeDefined();
  });

  test("cash needs no bank", () => {
    expect(validateAccountForm({ ...valid, kind: "cash", bankId: "" })).toEqual({});
  });

  test("the name and the balance are checked", () => {
    const errors = validateAccountForm({ ...valid, name: "  ", openingBalance: "1.500,50" });
    expect(errors.name).toBeDefined();
    expect(errors.openingBalance).toBeDefined();
  });
});

describe("request bodies", () => {
  const values = toAccountFormValues(account, "UYU");

  test("create sends the decimal string and the bank", () => {
    expect(toCreateAccountBody(values, BANK_ID)).toEqual({
      kind: "bank",
      currency: "UYU",
      name: "BROU pesos",
      bankId: BANK_ID,
      number: "001234567-00001",
      holder: "Iglesia El Ancla",
      openingBalance: "1500.50",
    });
  });

  test("cash drops the bank and the number even if they were typed", () => {
    const body = toCreateAccountBody({ ...values, kind: "cash" }, BANK_ID);
    expect(body.bankId).toBeNull();
    expect(body.number).toBeNull();
  });

  test("update carries the version and an empty holder as null", () => {
    const body = toUpdateAccountBody({ ...values, holder: " " }, BANK_ID, 3);
    expect(body.version).toBe(3);
    expect(body.holder).toBeNull();
  });
});
