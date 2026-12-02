import { describe, expect, test } from "bun:test";
import { describeSeriesFailure } from "./describeSeriesFailure";

function problem(status: number, code: string): Response {
  return new Response(JSON.stringify({ code }), { status });
}

describe("describeSeriesFailure", () => {
  test("tells the conflicts apart", async () => {
    expect(await describeSeriesFailure(problem(409, "stale_version"))).toContain("Recarga");
    expect(await describeSeriesFailure(problem(409, "slug_taken"))).toContain("slug");
    expect(await describeSeriesFailure(problem(409, "series_in_use"))).toContain("sermones");
    expect(await describeSeriesFailure(problem(409, "playlist_already_imported"))).toContain(
      "importada",
    );
  });

  test("explains each way a playlist import can fail", async () => {
    expect(await describeSeriesFailure(problem(422, "invalid_playlist_id"))).toContain("lista");
    expect(await describeSeriesFailure(problem(404, "playlist_not_found"))).toContain("YouTube");
    expect(await describeSeriesFailure(problem(503, "platform_unavailable"))).toContain("YouTube");
  });

  test("an unknown code or a body that is not JSON falls back to the status message", async () => {
    expect(await describeSeriesFailure(problem(403, "forbidden"))).toContain("rol");
    expect(await describeSeriesFailure(new Response("nope", { status: 500 }))).toContain(
      "No se pudo",
    );
    expect(await describeSeriesFailure(new Response("nope", { status: 409 }))).toContain(
      "conflicto",
    );
  });
});
