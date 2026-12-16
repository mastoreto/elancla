import { describe, expect, test } from "bun:test";
import { createMovementBody } from "./createMovementBody";
import { updateMovementBody, voidMovementBody } from "./updateMovementBody";

const ID = "01900000-0000-7000-8000-000000000001";
const OTHER_ID = "01900000-0000-7000-8000-000000000002";

const income = {
  kind: "income",
  accountId: ID,
  categoryId: OTHER_ID,
  operationDate: "2026-03-10",
  amount: "100",
  concept: "Ofrenda",
};

describe("createMovementBody", () => {
  test("an income takes the defaults: general fund, no designation, nothing confidential", () => {
    const parsed = createMovementBody.parse(income);
    expect(parsed).toMatchObject({
      kind: "income",
      fundId: null,
      designationNote: null,
      isConfidential: false,
      attachmentMediaFileIds: [],
    });
  });

  test("an expense needs a counterparty and blanks become null on the optional text", () => {
    expect(
      createMovementBody.safeParse({ ...income, kind: "expense" }).success,
    ).toBe(false);
    const parsed = createMovementBody.parse({
      ...income,
      kind: "expense",
      counterpartyName: " Ferretería ",
      documentNumber: "  ",
    });
    expect(parsed).toMatchObject({
      counterpartyName: "Ferretería",
      documentNumber: null,
      budgetApproved: false,
    });
  });

  test("a confidential designation needs its note", () => {
    expect(
      createMovementBody.safeParse({ ...income, isConfidential: true }).success,
    ).toBe(false);
    expect(
      createMovementBody.safeParse({
        ...income,
        isConfidential: true,
        designationNote: "Para una familia",
      }).success,
    ).toBe(true);
  });

  test("amounts are positive decimal strings with at most four decimals", () => {
    for (const amount of ["0", "-1", "abc", "1.23456", 100]) {
      expect(createMovementBody.safeParse({ ...income, amount }).success).toBe(
        false,
      );
    }
    expect(
      createMovementBody.safeParse({ ...income, amount: "0.0001" }).success,
    ).toBe(true);
  });

  test("transfers need two different accounts or funds, and the opening balance is not registrable", () => {
    const accountTransfer = {
      kind: "account_transfer",
      accountId: ID,
      toAccountId: ID,
      operationDate: "2026-03-10",
      amount: "5",
      concept: "Depósito",
    };
    expect(createMovementBody.safeParse(accountTransfer).success).toBe(false);
    expect(
      createMovementBody.safeParse({
        ...accountTransfer,
        toAccountId: OTHER_ID,
      }).success,
    ).toBe(true);
    const fundTransfer = {
      kind: "fund_transfer",
      accountId: ID,
      fromFundId: ID,
      toFundId: ID,
      operationDate: "2026-03-10",
      amount: "5",
      concept: "Asignación",
    };
    expect(createMovementBody.safeParse(fundTransfer).success).toBe(false);
    expect(
      createMovementBody.safeParse({ ...fundTransfer, toFundId: OTHER_ID })
        .success,
    ).toBe(true);
    expect(
      createMovementBody.safeParse({ ...income, kind: "opening_balance" })
        .success,
    ).toBe(false);
  });
});

describe("updateMovementBody", () => {
  const edit = { version: 1, reason: "Corrección", concept: "Nuevo" };

  test("needs a reason, a version and at least one editable field", () => {
    expect(updateMovementBody.safeParse(edit).success).toBe(true);
    expect(updateMovementBody.safeParse({ ...edit, reason: "" }).success).toBe(
      false,
    );
    expect(
      updateMovementBody.safeParse({ ...edit, reason: "ab" }).success,
    ).toBe(false);
    expect(
      updateMovementBody.safeParse({ version: 1, reason: "Corrección" })
        .success,
    ).toBe(false);
  });

  test("amount, account, currency and date are not accepted", () => {
    for (const field of [
      { amount: "5" },
      { accountId: ID },
      { currency: "USD" },
      { operationDate: "2026-01-01" },
    ]) {
      expect(updateMovementBody.safeParse({ ...edit, ...field }).success).toBe(
        false,
      );
    }
  });
});

describe("voidMovementBody", () => {
  test("needs a reason and the version", () => {
    expect(
      voidMovementBody.safeParse({ version: 2, reason: "Duplicado" }).success,
    ).toBe(true);
    expect(voidMovementBody.safeParse({ version: 2 }).success).toBe(false);
    expect(voidMovementBody.safeParse({ reason: "Duplicado" }).success).toBe(
      false,
    );
  });
});
