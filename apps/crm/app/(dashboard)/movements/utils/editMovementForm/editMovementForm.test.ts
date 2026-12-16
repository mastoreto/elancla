import { describe, expect, test } from "bun:test";
import type { MovementDetailDto } from "@ancla/contracts";
import { NEW_CATEGORY_OPTION } from "../createMovementForm";
import { toEditValues, toUpdateMovementBody, validateEditValues } from "./editMovementForm";

const CATEGORY = "01900000-0000-7000-8000-000000000030";
const FUND = "01900000-0000-7000-8000-000000000020";

const detail = {
  kind: "expense",
  concept: "Factura de luz",
  description: null,
  counterpartyName: "UTE",
  counterpartyTaxId: null,
  categoryId: CATEGORY,
  fundId: FUND,
  documentType: null,
  documentNumber: null,
  documentStatus: "pending",
  documentNote: null,
  billedToOrganization: false,
  signedByName: null,
  version: 3,
} as unknown as MovementDetailDto;

describe("validateEditValues", () => {
  test("asks for a reason of at least three letters", () => {
    const values = toEditValues(detail);
    expect(validateEditValues(values, detail).reason).toBeDefined();
    expect(validateEditValues({ ...values, reason: "ok" }, detail).reason).toBeDefined();
    expect(validateEditValues({ ...values, reason: "Typo" }, detail)).toEqual({});
  });

  test("an expense keeps its counterparty", () => {
    const values = { ...toEditValues(detail), reason: "Typo", counterpartyName: " " };
    expect(validateEditValues(values, detail).counterpartyName).toBeDefined();
  });

  test("a typed category needs its name", () => {
    const values = { ...toEditValues(detail), reason: "Typo", categoryId: NEW_CATEGORY_OPTION };
    expect(validateEditValues(values, detail).newCategoryName).toBeDefined();
  });
});

describe("toUpdateMovementBody", () => {
  test("sends only what changed, with the version and the reason", () => {
    const values = {
      ...toEditValues(detail),
      concept: "Factura de luz de noviembre",
      documentNumber: "A-99",
      reason: " Faltaba el mes ",
    };
    expect(toUpdateMovementBody(values, detail, CATEGORY)).toEqual({
      concept: "Factura de luz de noviembre",
      documentNumber: "A-99",
      version: 3,
      reason: "Faltaba el mes",
    });
  });

  test("nothing changed is no request", () => {
    expect(
      toUpdateMovementBody({ ...toEditValues(detail), reason: "Typo" }, detail, CATEGORY),
    ).toBeNull();
  });

  test("a created category replaces the old one", () => {
    const other = "01900000-0000-7000-8000-000000000031";
    const body = toUpdateMovementBody(
      {
        ...toEditValues(detail),
        categoryId: NEW_CATEGORY_OPTION,
        newCategoryName: "Luz",
        reason: "Rubro",
      },
      detail,
      other,
    );
    expect(body).toMatchObject({ categoryId: other });
  });

  test("a transfer leg only edits concept and description", () => {
    const leg = {
      ...detail,
      kind: "account_transfer",
      categoryId: null,
    } as unknown as MovementDetailDto;
    const values = {
      ...toEditValues(leg),
      concept: "Depósito de la ofrenda",
      counterpartyName: "ignored",
      reason: "Aclarar",
    };
    expect(toUpdateMovementBody(values, leg, "none")).toEqual({
      concept: "Depósito de la ofrenda",
      version: 3,
      reason: "Aclarar",
    });
  });
});
