import { describe, expect, test } from "bun:test";
import { ledgerPrintHref, pendingDocumentsPrintHref, voucherPrintHref } from "./treasuryPrintHrefs";

describe("treasury print addresses", () => {
  test("the book carries the period and the account when the period is whole", () => {
    expect(ledgerPrintHref({ from: "2026-01-01", to: "2026-01-31", accountId: "acc" })).toBe(
      "/el-ancla/movements/print/ledger?from=2026-01-01&to=2026-01-31&accountId=acc",
    );
  });

  test("a half period is dropped so the page asks for it", () => {
    expect(ledgerPrintHref({ from: "2026-01-01" })).toBe("/el-ancla/movements/print/ledger");
    expect(ledgerPrintHref()).toBe("/el-ancla/movements/print/ledger");
  });

  test("the voucher is addressed by the entry", () => {
    expect(voucherPrintHref("abc")).toBe("/el-ancla/movements/print/voucher/abc");
  });

  test("the pending list takes an optional period", () => {
    expect(pendingDocumentsPrintHref()).toBe("/el-ancla/movements/print/pending-documents");
    expect(pendingDocumentsPrintHref({ from: "2026-02-01" })).toBe(
      "/el-ancla/movements/print/pending-documents?from=2026-02-01",
    );
  });
});
