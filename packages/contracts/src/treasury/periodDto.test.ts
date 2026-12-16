import { describe, expect, test } from "bun:test";
import {
  closeFiscalYearBody,
  closePeriodBody,
  periodMonthParams,
  purgeRetentionBody,
  reopenPeriodBody,
} from "./index";

describe("period bodies", () => {
  test("closing needs no body fields: the note defaults to null and blank counts as none", () => {
    expect(closePeriodBody.parse({})).toEqual({ pendingDepositNote: null });
    expect(closePeriodBody.parse({ pendingDepositNote: "  " })).toEqual({
      pendingDepositNote: null,
    });
    expect(
      closePeriodBody.parse({ pendingDepositNote: " Ofrenda del domingo " }),
    ).toEqual({ pendingDepositNote: "Ofrenda del domingo" });
  });

  test("reopening and purging need a real reason", () => {
    expect(reopenPeriodBody.safeParse({ reason: "  " }).success).toBe(false);
    expect(
      reopenPeriodBody.safeParse({ reason: "Falta un depósito" }).success,
    ).toBe(true);
    expect(
      purgeRetentionBody.safeParse({ before: "2019-01-01", reason: "x" })
        .success,
    ).toBe(false);
  });

  test("closing the year needs the minutes and a date", () => {
    expect(
      closeFiscalYearBody.safeParse({
        assemblyDate: "2026-03-29",
        minutesReference: "",
      }).success,
    ).toBe(false);
    expect(
      closeFiscalYearBody.safeParse({
        assemblyDate: "29/03/2026",
        minutesReference: "Acta 14",
      }).success,
    ).toBe(false);
  });

  test("the route parameters are a year and a month of the calendar", () => {
    expect(periodMonthParams.parse({ year: "2025", month: "3" })).toEqual({
      year: 2025,
      month: 3,
    });
    expect(
      periodMonthParams.safeParse({ year: "2025", month: "13" }).success,
    ).toBe(false);
    expect(
      periodMonthParams.safeParse({ year: "1999", month: "1" }).success,
    ).toBe(false);
  });
});
