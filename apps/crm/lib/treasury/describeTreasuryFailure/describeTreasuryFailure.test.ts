import { describe, expect, test } from "bun:test";
import { describeTreasuryFailure } from "./describeTreasuryFailure";

const problem = (status: number, code?: string) =>
  new Response(JSON.stringify(code ? { code } : {}), { status });

describe("describeTreasuryFailure", () => {
  test("a known problem code gets its own message", async () => {
    expect(await describeTreasuryFailure(problem(409, "account_name_taken"))).toBe(
      "Ya hay una cuenta con ese nombre.",
    );
    expect(await describeTreasuryFailure(problem(409, "currency_in_use"))).toContain("Archívalas");
  });

  test("the period codes explain what the close or the lock asks for", async () => {
    expect(await describeTreasuryFailure(problem(409, "period_closed"))).toContain("reabra");
    expect(await describeTreasuryFailure(problem(400, "pending_deposit_note_required"))).toContain(
      "depositar",
    );
    expect(await describeTreasuryFailure(problem(409, "months_not_closed"))).toContain("meses");
  });

  test("an unknown 409 falls back to the generic conflict", async () => {
    expect(await describeTreasuryFailure(problem(409, "something_else"))).toContain("conflicto");
  });

  test("a body that is not JSON falls back to the status message", async () => {
    expect(await describeTreasuryFailure(new Response("nope", { status: 403 }))).toBe(
      "Tu rol no permite hacer esto.",
    );
  });
});
