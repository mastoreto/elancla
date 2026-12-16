import { describe, expect, test } from "bun:test";
import {
  EMPTY_FISCAL_YEAR_VALUES,
  hasFiscalYearErrors,
  isReopenReasonValid,
  toCloseFiscalYearBody,
  toClosePeriodBody,
  toReopenPeriodBody,
  validateFiscalYearForm,
  validatePendingDepositNote,
} from "./periodForms";

const TODAY = "2027-02-12";

describe("pending deposit note", () => {
  test("is demanded only when the cash did not close at zero", () => {
    expect(validatePendingDepositNote("", false)).toBeUndefined();
    expect(validatePendingDepositNote("  ", true)).toBeDefined();
    expect(validatePendingDepositNote("Ofrenda del domingo 29", true)).toBeUndefined();
  });

  test("the body trims it and sends null when empty", () => {
    expect(toClosePeriodBody("  Ofrenda del 29 ")).toEqual({
      pendingDepositNote: "Ofrenda del 29",
    });
    expect(toClosePeriodBody("   ")).toEqual({ pendingDepositNote: null });
  });
});

describe("reopen reason", () => {
  test("needs a few letters, ignoring the spaces around", () => {
    expect(isReopenReasonValid("  ab ")).toBe(false);
    expect(isReopenReasonValid("Falta un recibo")).toBe(true);
    expect(toReopenPeriodBody("  Falta un recibo ")).toEqual({ reason: "Falta un recibo" });
  });
});

describe("fiscal year form", () => {
  test("an empty form asks for both fields", () => {
    const errors = validateFiscalYearForm(EMPTY_FISCAL_YEAR_VALUES, TODAY);
    expect(errors.assemblyDate).toBeDefined();
    expect(errors.minutesReference).toBeDefined();
    expect(hasFiscalYearErrors(errors)).toBe(true);
  });

  test("a future assembly is refused, today is allowed", () => {
    const values = { assemblyDate: "2027-03-01", minutesReference: "Acta 4" };
    expect(validateFiscalYearForm(values, TODAY).assemblyDate).toContain("futuro");
    expect(validateFiscalYearForm({ ...values, assemblyDate: TODAY }, TODAY)).toEqual({});
  });

  test("the body trims the minutes reference", () => {
    expect(
      toCloseFiscalYearBody({ assemblyDate: "2027-02-10", minutesReference: " Acta 4, libro 2 " }),
    ).toEqual({ assemblyDate: "2027-02-10", minutesReference: "Acta 4, libro 2" });
  });
});
