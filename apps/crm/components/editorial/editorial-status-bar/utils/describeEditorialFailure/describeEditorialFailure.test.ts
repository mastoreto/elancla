import { describe, expect, test } from "bun:test";
import { describeEditorialFailure } from "./describeEditorialFailure";

function problem(status: number, code?: string): Response {
  return new Response(JSON.stringify({ code }), { status });
}

describe("describeEditorialFailure", () => {
  test("a known problem code gets its own message", async () => {
    expect(await describeEditorialFailure(problem(409, "slug_taken"))).toContain("slug");
    expect(await describeEditorialFailure(problem(409, "slug_locked"))).toContain("ya publicado");
    expect(await describeEditorialFailure(problem(400, "invalid_author"))).toContain("autor");
    expect(await describeEditorialFailure(problem(400, "invalid_media"))).toContain("imagen");
  });

  test("the calendar event codes get their own message", async () => {
    expect(await describeEditorialFailure(problem(409, "year_not_published"))).toContain(
      "borrador",
    );
    expect(await describeEditorialFailure(problem(409, "year_mismatch"))).toContain("año");
    expect(await describeEditorialFailure(problem(400, "invalid_place"))).toContain("lugar");
    expect(await describeEditorialFailure(problem(400, "invalid_ministry"))).toContain(
      "ministerios",
    );
  });

  test("the sermon and video platform codes get their own message", async () => {
    expect(await describeEditorialFailure(problem(400, "invalid_show"))).toContain("programa");
    expect(await describeEditorialFailure(problem(400, "invalid_preacher"))).toContain(
      "predicador",
    );
    expect(await describeEditorialFailure(problem(422, "invalid_video_id"))).toContain("enlace");
    expect(await describeEditorialFailure(problem(404, "video_not_found"))).toContain("YouTube");
    expect(await describeEditorialFailure(problem(422, "video_private"))).toContain("privado");
    expect(await describeEditorialFailure(problem(409, "video_already_linked"))).toContain("ya");
    expect(await describeEditorialFailure(problem(503, "platform_unavailable"))).toContain(
      "más tarde",
    );
    expect(await describeEditorialFailure(problem(409, "sermon_live"))).toContain("publicado");
  });

  test("without a known code it falls back to the status", async () => {
    expect(await describeEditorialFailure(problem(409))).toContain("Recarga");
    expect(await describeEditorialFailure(problem(403))).toContain("rol");
  });

  test("a body that is not JSON still gets the status message", async () => {
    expect(await describeEditorialFailure(new Response("x", { status: 404 }))).toContain("Recarga");
  });
});
