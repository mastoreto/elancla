import { describe, expect, test } from "bun:test";
import { cashVoucherQuery } from "./cashVoucherDto";
import { pendingDocumentsQuery } from "./pendingDocumentsDto";
import { treasuryLedgerQuery } from "./treasuryLedgerDto";

describe("treasuryLedgerQuery", () => {
  test("takes a period and defaults the format to print", () => {
    const parsed = treasuryLedgerQuery.parse({
      from: "2026-01-01",
      to: "2026-12-31",
    });
    expect(parsed.format).toBe("print");
    expect(parsed.accountId).toBeUndefined();
  });

  test("rejects a period that ends before it starts", () => {
    const result = treasuryLedgerQuery.safeParse({
      from: "2026-03-02",
      to: "2026-03-01",
    });
    expect(result.success).toBe(false);
  });

  test("accepts a single day and a leap year, not more than a year", () => {
    expect(
      treasuryLedgerQuery.safeParse({ from: "2026-03-01", to: "2026-03-01" })
        .success,
    ).toBe(true);
    expect(
      treasuryLedgerQuery.safeParse({ from: "2024-01-01", to: "2024-12-31" })
        .success,
    ).toBe(true);
    expect(
      treasuryLedgerQuery.safeParse({ from: "2026-01-01", to: "2027-01-02" })
        .success,
    ).toBe(false);
  });

  test("needs both ends and refuses an unknown format or parameter", () => {
    expect(treasuryLedgerQuery.safeParse({ from: "2026-01-01" }).success).toBe(
      false,
    );
    expect(
      treasuryLedgerQuery.safeParse({
        from: "2026-01-01",
        to: "2026-01-31",
        format: "docx",
      }).success,
    ).toBe(false);
    expect(
      treasuryLedgerQuery.safeParse({
        from: "2026-01-01",
        to: "2026-01-31",
        extra: 1,
      }).success,
    ).toBe(false);
  });
});

describe("pendingDocumentsQuery", () => {
  test("every field is optional but a closed period cannot be reversed", () => {
    expect(pendingDocumentsQuery.safeParse({}).success).toBe(true);
    expect(
      pendingDocumentsQuery.safeParse({ from: "2026-05-01" }).success,
    ).toBe(true);
    expect(
      pendingDocumentsQuery.safeParse({ from: "2026-05-02", to: "2026-05-01" })
        .success,
    ).toBe(false);
  });
});

describe("cashVoucherQuery", () => {
  test("only carries the format", () => {
    expect(cashVoucherQuery.parse({ format: "pdf" }).format).toBe("pdf");
    expect(cashVoucherQuery.safeParse({ from: "2026-01-01" }).success).toBe(
      false,
    );
  });
});
