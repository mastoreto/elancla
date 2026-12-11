import { describe, expect, test } from "bun:test";
import { formatEditionDay, formatEditionPeriod } from "./formatEditionPeriod";

describe("formatEditionPeriod", () => {
  test("shows the year once when both dates share it", () => {
    expect(formatEditionPeriod("2027-01-13", "2027-02-28")).toBe("13 ene – 28 feb 2027");
  });

  test("shows both years across a year change", () => {
    expect(formatEditionPeriod("2026-12-20", "2027-01-10")).toBe("20 dic 2026 – 10 ene 2027");
  });
});

describe("formatEditionDay", () => {
  test("shows day, month and year", () => {
    expect(formatEditionDay("2027-02-28")).toBe("28 feb 2027");
  });
});
