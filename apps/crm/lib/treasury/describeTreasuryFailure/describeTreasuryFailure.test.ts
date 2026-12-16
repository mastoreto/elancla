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

  test("an unknown 409 falls back to the generic conflict", async () => {
    expect(await describeTreasuryFailure(problem(409, "something_else"))).toContain("conflicto");
  });

  test("a body that is not JSON falls back to the status message", async () => {
    expect(await describeTreasuryFailure(new Response("nope", { status: 403 }))).toBe(
      "Tu rol no permite hacer esto.",
    );
  });
});
