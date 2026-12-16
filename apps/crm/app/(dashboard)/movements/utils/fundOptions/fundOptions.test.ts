import { describe, expect, test } from "bun:test";
import type { FundDto } from "@ancla/contracts";
import { fundOptions, generalFundIdOf } from "./fundOptions";

const fund = (overrides: Partial<FundDto>): FundDto => ({
  id: "f",
  kind: "ministry",
  name: "Jóvenes",
  ministryId: null,
  projectId: null,
  version: 1,
  archivedAt: null,
  ...overrides,
});

const funds = [
  fund({ id: "g", kind: "general", name: "General" }),
  fund({ id: "m", name: "Jóvenes" }),
  fund({ id: "p", kind: "project", name: "Templo" }),
  fund({ id: "a", name: "Antiguo", archivedAt: "2026-01-01T00:00:00.000Z" }),
];

describe("fundOptions", () => {
  test("lists the general and ministry funds, not projects or archived ones", () => {
    expect(fundOptions(funds)).toEqual([
      { value: "g", label: "General (por defecto)" },
      { value: "m", label: "Jóvenes" },
    ]);
  });
});

describe("generalFundIdOf", () => {
  test("finds the general fund", () => {
    expect(generalFundIdOf(funds)).toBe("g");
    expect(generalFundIdOf([])).toBeNull();
  });
});
