import { describe, expect, test } from "bun:test";
import { describeSendResult } from "./issueSendResult";

describe("describeSendResult", () => {
  test("a clean send is a success", () => {
    const outcome = describeSendResult({ delivered: 12, failed: 0 });
    expect(outcome.tone).toBe("success");
    expect(outcome.message).toContain("12 entregas");
  });

  test("failures are a warning that says they can be retried", () => {
    const outcome = describeSendResult({ delivered: 10, failed: 2 });
    expect(outcome.tone).toBe("warning");
    expect(outcome.message).toContain("2 quedaron pendientes");
    expect(outcome.message).toContain("reanudar");
  });

  test("uses the singular", () => {
    expect(describeSendResult({ delivered: 1, failed: 0 }).message).toContain("1 entrega.");
    expect(describeSendResult({ delivered: 0, failed: 1 }).message).toContain("1 quedó pendiente");
  });
});
