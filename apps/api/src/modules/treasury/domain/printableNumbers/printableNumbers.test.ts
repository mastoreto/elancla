import { describe, expect, test } from "bun:test";
import {
  buildLedgerNumber,
  buildPendingDocumentsNumber,
} from "./printableNumbers";

describe("printable document numbers", () => {
  test("the ledger is numbered by its period", () => {
    expect(buildLedgerNumber("2026-01-01", "2026-12-31")).toBe(
      "LT-20260101-20261231",
    );
  });

  test("the pending documents list is numbered by its day", () => {
    expect(buildPendingDocumentsNumber("2026-12-16")).toBe("CF-20261216");
  });
});
