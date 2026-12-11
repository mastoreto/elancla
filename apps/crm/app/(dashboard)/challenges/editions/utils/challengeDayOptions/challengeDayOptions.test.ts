import { describe, expect, test } from "bun:test";
import { challengeDayOptions, readingSpanText } from "./challengeDayOptions";

describe("challengeDayOptions", () => {
  test("numbers each day of the edition from its start", () => {
    expect(challengeDayOptions("2027-01-01", "2027-01-03")).toEqual([
      { value: "2027-01-01", label: "Día 1 · vie 1 ene" },
      { value: "2027-01-02", label: "Día 2 · sáb 2 ene" },
      { value: "2027-01-03", label: "Día 3 · dom 3 ene" },
    ]);
  });

  test("is empty until both dates are set or when they are reversed", () => {
    expect(challengeDayOptions("", "2027-01-03")).toEqual([]);
    expect(challengeDayOptions("2027-01-03", "2027-01-01")).toEqual([]);
  });
});

describe("readingSpanText", () => {
  test("a single day spans from midnight to the last minute", () => {
    expect(readingSpanText("2027-01-01", "2027-01-01")).toBe(
      "Del vie 1 ene a las 00:00 al vie 1 ene a las 23:59.",
    );
  });
});
