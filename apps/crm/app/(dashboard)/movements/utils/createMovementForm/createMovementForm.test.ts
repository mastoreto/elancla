import { describe, expect, test } from "bun:test";
import type { TreasuryAccountDto } from "@ancla/contracts";
import {
  AUTO_STATUS_OPTION,
  type CreateMovementFormValues,
  depositValues,
  emptyCreateValues,
  hasFormErrors,
  NEW_CATEGORY_OPTION,
  NONE_OPTION,
  toCreateMovementBody,
  validateCreateValues,
} from "./createMovementForm";

const account = (overrides: Partial<TreasuryAccountDto>): TreasuryAccountDto => ({
  id: "01900000-0000-7000-8000-000000000010",
  name: "Caja",
  kind: "cash",
  bankId: null,
  bankName: null,
  number: null,
  holder: null,
  currency: "UYU",
  openingBalance: "0.0000",
  version: 1,
  archivedAt: null,
  ...overrides,
});

const CASH = account({ id: "01900000-0000-7000-8000-000000000010" });
const BANK = account({
  id: "01900000-0000-7000-8000-000000000011",
  name: "BROU",
  kind: "bank",
  bankId: "01900000-0000-7000-8000-000000000099",
});
const DOLLARS = account({
  id: "01900000-0000-7000-8000-000000000012",
  name: "BROU USD",
  currency: "USD",
});
const GENERAL_FUND = "01900000-0000-7000-8000-000000000020";
const CATEGORY = "01900000-0000-7000-8000-000000000030";
const context = {
  accounts: [CASH, BANK, DOLLARS],
  generalFundId: GENERAL_FUND,
  today: "2026-12-16",
};

const filled = (overrides: Partial<CreateMovementFormValues>): CreateMovementFormValues => ({
  ...emptyCreateValues(context),
  amount: "1500,50",
  concept: "Ofrenda dominical",
  categoryId: CATEGORY,
  ...overrides,
});

describe("emptyCreateValues", () => {
  test("starts as an income today in the first account and the general fund", () => {
    const values = emptyCreateValues(context);
    expect(values).toMatchObject({
      kind: "income",
      accountId: CASH.id,
      fundId: GENERAL_FUND,
      operationDate: "2026-12-16",
    });
  });
});

describe("depositValues", () => {
  test("moves cash to the bank account of the same currency", () => {
    expect(depositValues(context)).toMatchObject({
      kind: "account_transfer",
      accountId: CASH.id,
      toAccountId: BANK.id,
    });
  });

  test("is not offered without a bank account in the currency of a cash account", () => {
    expect(depositValues({ ...context, accounts: [CASH, DOLLARS] })).toBeNull();
    expect(
      depositValues({
        ...context,
        accounts: [CASH, { ...BANK, archivedAt: "2026-01-01T00:00:00.000Z" }],
      }),
    ).toBeNull();
  });
});

describe("validateCreateValues", () => {
  test("a complete income is valid", () => {
    expect(validateCreateValues(filled({}), context.accounts)).toEqual({});
  });

  test("the amount must be greater than zero", () => {
    expect(validateCreateValues(filled({ amount: "0" }), context.accounts).amount).toBeDefined();
    expect(validateCreateValues(filled({ amount: "abc" }), context.accounts).amount).toBeDefined();
    expect(validateCreateValues(filled({ amount: "-5" }), context.accounts).amount).toBeDefined();
  });

  test("an expense needs the counterparty and a category", () => {
    const errors = validateCreateValues(
      filled({ kind: "expense", categoryId: NONE_OPTION }),
      context.accounts,
    );
    expect(errors.counterpartyName).toBeDefined();
    expect(errors.categoryId).toBeDefined();
  });

  test("a typed category needs its name", () => {
    const errors = validateCreateValues(
      filled({ categoryId: NEW_CATEGORY_OPTION }),
      context.accounts,
    );
    expect(errors.newCategoryName).toBeDefined();
  });

  test("a confidential offering needs its note", () => {
    const errors = validateCreateValues(filled({ isConfidential: true }), context.accounts);
    expect(errors.designationNote).toBeDefined();
  });

  test("an account transfer needs two different accounts of one currency", () => {
    const transfer = (toAccountId: string) =>
      validateCreateValues(
        filled({ kind: "account_transfer", accountId: CASH.id, toAccountId }),
        context.accounts,
      );
    expect(transfer("").toAccountId).toBeDefined();
    expect(transfer(CASH.id).toAccountId).toBeDefined();
    expect(transfer(DOLLARS.id).toAccountId).toBeDefined();
    expect(hasFormErrors(transfer(BANK.id))).toBe(false);
  });

  test("a fund transfer needs two different funds", () => {
    const errors = validateCreateValues(
      filled({ kind: "fund_transfer", fromFundId: GENERAL_FUND, toFundId: GENERAL_FUND }),
      context.accounts,
    );
    expect(errors.toFundId).toBeDefined();
  });
});

describe("toCreateMovementBody", () => {
  const parts = { categoryId: CATEGORY, attachmentMediaFileIds: [] };

  test("builds an income with decimal-string money and nulls for blanks", () => {
    expect(toCreateMovementBody(filled({}), parts)).toMatchObject({
      kind: "income",
      amount: "1500.50",
      concept: "Ofrenda dominical",
      counterpartyName: null,
      description: null,
      documentStatus: null,
      paymentMethod: null,
      isConfidential: false,
    });
  });

  test("builds an expense with its counterparty and the budget mark", () => {
    const body = toCreateMovementBody(
      filled({
        kind: "expense",
        counterpartyName: " UTE ",
        budgetApproved: true,
        documentType: "invoice",
        documentNumber: "A-12",
        documentStatus: AUTO_STATUS_OPTION,
      }),
      parts,
    );
    expect(body).toMatchObject({
      kind: "expense",
      counterpartyName: "UTE",
      budgetApproved: true,
      documentType: "invoice",
      documentNumber: "A-12",
      documentStatus: null,
    });
  });

  test("builds the transfers without ledger fields", () => {
    expect(
      toCreateMovementBody(filled({ kind: "account_transfer", toAccountId: BANK.id }), parts),
    ).toMatchObject({ kind: "account_transfer", accountId: CASH.id, toAccountId: BANK.id });
    expect(
      toCreateMovementBody(
        filled({ kind: "fund_transfer", fromFundId: GENERAL_FUND, toFundId: "other" }),
        parts,
      ),
    ).toMatchObject({ kind: "fund_transfer", fromFundId: GENERAL_FUND, toFundId: "other" });
  });

  test("carries the uploaded files", () => {
    const body = toCreateMovementBody(filled({}), {
      categoryId: CATEGORY,
      attachmentMediaFileIds: ["f1"],
    });
    expect(body.attachmentMediaFileIds).toEqual(["f1"]);
  });
});
