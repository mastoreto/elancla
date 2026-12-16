import { describe, expect, test } from "bun:test";
import { resolveDocumentStatus } from "./resolveDocumentStatus";

describe("resolveDocumentStatus", () => {
  test("an expense without type and number is pending", () => {
    for (const fields of [
      { documentType: null, documentNumber: null },
      { documentType: "INVOICE" as const, documentNumber: null },
      { documentType: null, documentNumber: "A-1" },
    ]) {
      expect(
        resolveDocumentStatus({
          kind: "EXPENSE",
          documentStatus: null,
          ...fields,
        }),
      ).toBe("PENDING");
    }
  });

  test("an expense with type and number is presented", () => {
    expect(
      resolveDocumentStatus({
        kind: "EXPENSE",
        documentType: "INVOICE",
        documentNumber: "A-1",
        documentStatus: null,
      }),
    ).toBe("PRESENTED");
  });

  test("what was said explicitly stays, and an income tracks nothing by itself", () => {
    expect(
      resolveDocumentStatus({
        kind: "EXPENSE",
        documentType: "INVOICE",
        documentNumber: "A-1",
        documentStatus: "PENDING",
      }),
    ).toBe("PENDING");
    expect(
      resolveDocumentStatus({
        kind: "INCOME",
        documentType: null,
        documentNumber: null,
        documentStatus: null,
      }),
    ).toBeNull();
    expect(
      resolveDocumentStatus({
        kind: "INCOME",
        documentType: null,
        documentNumber: null,
        documentStatus: "PRESENTED",
      }),
    ).toBe("PRESENTED");
  });
});
