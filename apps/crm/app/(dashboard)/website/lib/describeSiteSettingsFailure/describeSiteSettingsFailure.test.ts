import { describe, expect, test } from "bun:test";
import { describeSiteSettingsFailure } from "./describeSiteSettingsFailure";

function problem(status: number, code: string): Response {
  return new Response(JSON.stringify({ code }), { status });
}

describe("describeSiteSettingsFailure", () => {
  test("explains that the newsletter needs the privacy policy page", async () => {
    expect(await describeSiteSettingsFailure(problem(409, "privacy_policy_required"))).toBe(
      "Para activar el newsletter primero publica la página de política de privacidad (/privacidad).",
    );
  });

  test("any other 409 is a stale version", async () => {
    expect(await describeSiteSettingsFailure(problem(409, "stale_version"))).toContain("recargá");
    expect(await describeSiteSettingsFailure(new Response("nope", { status: 409 }))).toContain(
      "recargá",
    );
  });

  test("other statuses fall back to the generic message", async () => {
    expect(await describeSiteSettingsFailure(problem(403, "forbidden"))).toContain("rol");
    expect(await describeSiteSettingsFailure(new Response("x", { status: 500 }))).toContain(
      "No se pudo",
    );
  });
});
