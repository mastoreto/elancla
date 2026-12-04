import { describe, expect, test } from "bun:test";
import { describeNewsletterFailure } from "./describeNewsletterFailure";

function problem(status: number, code: string): Response {
  return new Response(JSON.stringify({ code }), { status });
}

describe("describeNewsletterFailure", () => {
  test("tells the issue conflicts apart", async () => {
    expect(await describeNewsletterFailure(problem(409, "stale_version"))).toContain("Recarga");
    expect(await describeNewsletterFailure(problem(409, "issue_not_draft"))).toContain(
      "borradores",
    );
    expect(await describeNewsletterFailure(problem(409, "issue_already_sent"))).toContain(
      "ya se mandó",
    );
    expect(await describeNewsletterFailure(problem(409, "public_site_url_required"))).toContain(
      "dirección pública",
    );
  });

  test("tells the post errors apart", async () => {
    expect(await describeNewsletterFailure(problem(422, "post_not_live"))).toContain("publicado");
    expect(await describeNewsletterFailure(problem(400, "invalid_post"))).toContain("artículos");
  });

  test("an unknown code falls back to the status message", async () => {
    expect(await describeNewsletterFailure(new Response("nope", { status: 409 }))).toContain(
      "conflicto",
    );
  });
});
